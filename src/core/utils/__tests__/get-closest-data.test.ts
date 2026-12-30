/** @jest-environment jsdom */

import {group} from 'd3-array';
import {scaleLinear, scaleLog, scaleOrdinal} from 'd3-scale';
import get from 'es-toolkit/compat/get';

import {defineSeriesPlugin} from '@gravity-ui/charts/core';
import {
    createSeriesRegistry,
    registerSeriesPlugin,
    builtInSeriesRegistry as registry,
} from '~core/series/seriesRegistry';

import type {PreparedAreaData} from '../../../plugins/area/types';
import type {PreparedAreaRangeData} from '../../../plugins/area-range/types';
import {prepareBarXSeries} from '../../../plugins/bar-x/prepare-bar-x-series';
import {prepareBarXData} from '../../../plugins/bar-x/prepare-data';
import type {PreparedBarXData} from '../../../plugins/bar-x/types';
import type {PreparedBarYData} from '../../../plugins/bar-y/types';
import {getCurveFactory} from '../../../plugins/interpolation';
import {linePlugin} from '../../../plugins/line';
import {prepareLineData} from '../../../plugins/line/prepare-data';
import {prepareLineSeries} from '../../../plugins/line/prepare-line-series';
import type {PreparedPieData} from '../../../plugins/pie/types';
import {scatterPlugin} from '../../../plugins/scatter';
import {prepareScatterData} from '../../../plugins/scatter/prepare-data';
import {prepareScatterSeries} from '../../../plugins/scatter/prepare-scatter-series';
import type {LineSeries, ScatterClusterData, ScatterSeries} from '../../../types';
import type {PreparedXAxis, PreparedYAxis} from '../../axes/types';
import type {PreparedSplit} from '../../layout/split-types';
import {samplePlugin} from '../../series/__tests__/fixtures/custom-plugin';
import type {SamplePluginTypes} from '../../series/__tests__/fixtures/custom-plugin';
import type {PreparedLegend} from '../../series/types';
import type {ShapesBySeriesType} from '../../shapes/types';
import {getTooltipHeader} from '../../tooltip/header';
import {getClosestPoints} from '../get-closest-data';

const getId = (item: {series: object}) => get(item.series, 'id');

const BOUNDS = {boundsWidth: 300, boundsHeight: 400};
const LINE_Y = 300;
const SCATTER_Y = 20;

// Pixel scales: data x is the pixel x, data y is counted from the bottom of the plot.
const xScale = scaleLinear().domain([0, BOUNDS.boundsWidth]).range([0, BOUNDS.boundsWidth]);
const yScale = scaleLinear().domain([0, BOUNDS.boundsHeight]).range([BOUNDS.boundsHeight, 0]);
const toDataY = (pixelY: number) => BOUNDS.boundsHeight - pixelY;

const prepareArgs = {
    xAxis: {type: 'linear'} as PreparedXAxis,
    xScale,
    yAxis: [{type: 'linear', plotIndex: 0}] as PreparedYAxis[],
    yScale: [yScale],
    split: {plots: [{top: 0, height: BOUNDS.boundsHeight}]} as PreparedSplit,
    isOutsideBounds: () => false,
    ...BOUNDS,
};
const seriesArgs = {
    colorScale: scaleOrdinal([] as string[], ['#000']),
    colors: [],
    legend: {enabled: false} as PreparedLegend,
};

type PixelPoint = [number, number];

async function prepareLine(
    points: PixelPoint[],
    options: Partial<Omit<LineSeries, 'type' | 'data'>> = {},
) {
    const series = prepareLineSeries({
        ...seriesArgs,
        series: [
            {
                type: 'line',
                name: 'line',
                lineWidth: 3,
                marker: {enabled: false},
                ...options,
                data: points.map(([x, y]) => ({x, y: toDataY(y)})),
            },
        ],
    });
    return prepareLineData({...prepareArgs, series, getCurveFactory});
}

async function prepareScatter(
    points: Array<{x: number; y: number; radius?: number; custom?: unknown}>,
    options: Partial<Omit<ScatterSeries, 'type' | 'data'>> = {},
) {
    const series = prepareScatterSeries({
        ...seriesArgs,
        series: [
            {
                type: 'scatter',
                name: 'scatter',
                ...options,
                data: points.map((p) => ({...p, y: toDataY(p.y)})),
            },
        ],
    });
    const {shapes} = await prepareScatterData({...prepareArgs, series});
    return shapes;
}

/** Only the fields read by the area tooltip plugin. */
function getArea(points: PixelPoint[], y0: number, width = 1) {
    const series = {type: 'area', id: 'area', name: 'area', color: '#8ad554'};
    const area: Pick<PreparedAreaData, 'markers' | 'width'> & {
        series: typeof series;
        points: Array<{x: number; y: number; y0: number; data: object; series: typeof series}>;
    } = {
        series,
        markers: [],
        width,
        points: points.map(([x, y]) => ({x, y, y0, data: {x, y}, series})),
    };
    return area;
}

/** Only the fields read by the bar-y tooltip plugin. */
function getBarY(
    rects: Array<Pick<PreparedBarYData, 'x' | 'y' | 'width' | 'height'>>,
    options: {borderRadius?: number; borderWidth?: number} = {},
) {
    const series = {
        type: 'bar-y',
        id: 'bar',
        name: 'bar',
        color: '#000',
        borderRadius: options.borderRadius ?? 0,
    };
    return rects.map((rect, index) => ({
        ...rect,
        borderWidth: options.borderWidth ?? 0,
        borderRadius: Math.min(rect.height, rect.width / 2, series.borderRadius),
        data: {x: rect.width, y: 0, index},
        series,
    }));
}

/** Only the fields read by the bar-x tooltip plugin. */
function getBarX(
    rects: Array<Pick<PreparedBarXData, 'x' | 'y' | 'width' | 'height'>>,
    options: {borderRadius?: number; valueEndPadding?: number} = {},
) {
    const series = {
        type: 'bar-x',
        id: 'bar-x',
        name: 'bar-x',
        color: '#000',
        borderRadius: options.borderRadius ?? 0,
    };
    return rects.map((rect, index) => ({
        ...rect,
        valueEndPadding: options.valueEndPadding ?? 0,
        borderWidth: 0,
        isStackEnd: true,
        extendsUp: true,
        data: {x: index, y: rect.height},
        series,
    }));
}

/** Only the fields read by the area-range tooltip plugin. */
function getAreaRange(columns: Array<[number, number, number]>, width: number) {
    const series = {type: 'area-range', id: 'area-range', name: 'area-range', color: '#000'};
    const item: Pick<PreparedAreaRangeData, 'width'> & {
        series: typeof series;
        points: Array<{x: number; y0: number; y1: number; data: object; series: typeof series}>;
    } = {
        series,
        width,
        points: columns.map(([x, y0, y1]) => ({x, y0, y1, data: {x, low: y0, high: y1}, series})),
    };
    return item;
}

/** A single-slice pie; only the fields read by the pie tooltip plugin. */
function getPie(args: {center: [number, number]; radius: number; innerRadius: number}) {
    const series = {type: 'pie', id: 'pie', name: 'pie', data: [{value: 1}]};
    const pie = {center: args.center, innerRadius: args.innerRadius, series};
    const segment = {
        startAngle: 0,
        endAngle: 2 * Math.PI,
        data: {radius: args.radius, pie, series, percentage: 100},
    };
    return {...pie, segments: [segment]} as unknown as PreparedPieData;
}

/** Layer indexes in render order, bottom to top. */
function getLayers(...ids: string[]) {
    return new Map(ids.map((id, index) => [id, index]));
}

type TestShape = {series: {type: string}} | {point: {series: {type: string}}};

function lookupData(shapes: TestShape[]): ShapesBySeriesType {
    return group(shapes, (data) => ('series' in data ? data.series.type : data.point.series.type));
}

function getActive(
    data: TestShape[],
    position: [number, number],
    layerIndexes = new Map<string, number>(),
) {
    const hovered = getClosestPoints({
        registry,
        position,
        shapesBySeriesType: lookupData(data),
        layerIndexes,
        ...BOUNDS,
    });
    const closest = hovered.filter((item) => item.closest);
    expect(closest).toHaveLength(1);
    return closest[0];
}

describe('getClosestPoints with mixed series types', () => {
    const linePoints: PixelPoint[] = [
        [100, LINE_Y],
        [200, LINE_Y],
    ];
    const scatterPoints = [
        {x: 100, y: SCATTER_Y},
        {x: 200, y: SCATTER_Y},
    ];

    test('selects the line under the pointer instead of a distant scatter point', async () => {
        const line = await prepareLine(linePoints);
        const scatter = await prepareScatter(scatterPoints);
        const active = getActive([...line, ...scatter], [200, LINE_Y - 2]);
        expect(getId(active)).toBe(line[0].series.id);
        expect(active.data).toBe(line[0].points[1].data);
    });

    test('selects the scatter point under the pointer', async () => {
        const line = await prepareLine(linePoints);
        const scatter = await prepareScatter(scatterPoints);
        const active = getActive([...line, ...scatter], [200, SCATTER_Y + 2]);
        expect(getId(active)).toBe(scatter[1].point.series.id);
        expect(active.data).toBe(scatter[1].point.data);
    });

    test('measures the distance to the line between its points', async () => {
        const line = await prepareLine(linePoints);
        const scatter = await prepareScatter([{x: 150, y: LINE_Y - 20}]);
        expect(getId(getActive([...line, ...scatter], [150, LINE_Y]))).toBe(line[0].series.id);
    });

    test('selects the lookup series under the pointer, not the one closest by Y in its column', async () => {
        // In the nearest X column the pointer is closer to B by Y, while it lies on A.
        const [a] = await prepareLine(
            [
                [0, 0],
                [200, 200],
            ],
            {name: 'a'},
        );
        const [b] = await prepareLine(
            [
                [0, 90],
                [200, 0],
            ],
            {name: 'b'},
        );
        const scatter = await prepareScatter([{x: 90, y: 50}]);
        const active = getActive([a, b, ...scatter], [90, 90]);
        expect(getId(active)).toBe(a.series.id);
        expect(active.data).toBe(a.points[0].data);
    });

    test('keeps the line under the pointer when the nearest X column belongs to another series', async () => {
        // The area and the line have different X grids: the nearest column belongs to the area,
        // the line has no point there but is drawn under the pointer.
        const area = getArea(
            [
                [100, 350],
                [150, 350],
                [200, 350],
            ],
            400,
        );
        const [line] = await prepareLine([
            [0, 150],
            [250, 150],
        ]);
        const scatter = await prepareScatter([{x: 150, y: 160, radius: 1}]);
        const hovered = getClosestPoints({
            registry,
            position: [150, 150],
            shapesBySeriesType: lookupData([area, ...scatter, line]),
            layerIndexes: getLayers('area', scatter[0].point.series.id, line.series.id),
            ...BOUNDS,
        });
        const closest = hovered.filter((item) => item.closest);
        expect(closest).toHaveLength(1);
        expect(getId(closest[0])).toBe(line.series.id);
        // The nearest point of the line on its own grid.
        expect(closest[0].data).toBe(line.points[1].data);
        // The area rows of the column stay in the tooltip.
        expect(hovered.filter((item) => getId(item) === 'area')).toHaveLength(1);
    });

    test.each([false, true])(
        'uses the closest bar and its header across a missing column (reversed: %s)',
        async (reverse) => {
            const bars = getBarX([
                {x: 10, y: 50, width: 80, height: 150},
                {x: 210, y: 50, width: 80, height: 150},
            ]);
            const target = bars[1];
            if (reverse) {
                bars.reverse();
            }
            const line = await prepareLine([[150, 190]]);
            const hovered = getClosestPoints({
                registry,
                position: [199, 100],
                shapesBySeriesType: lookupData([...bars, ...line]),
                ...BOUNDS,
            });
            expect(hovered.find((item) => item.closest)?.data).toBe(target.data);
            expect(getTooltipHeader(hovered, registry)?.item.data).toBe(target.data);
        },
    );

    test('aligns the line row and header with the hovered bar on a denser line grid', async () => {
        const series = prepareBarXSeries({
            ...seriesArgs,
            series: [{type: 'bar-x', name: 'Bar', data: [{x: 150, y: 350}]}],
        });
        const [bar] = await prepareBarXData({...prepareArgs, series, seriesOptions: {}});
        const [line] = await prepareLine([
            [150, 300],
            [150.25, 200],
            [170, 250],
        ]);
        for (const y of [bar.y + 1, bar.y - 1]) {
            const hovered = getClosestPoints({
                registry,
                ...BOUNDS,
                position: [170, y],
                shapesBySeriesType: lookupData([bar, line]),
                layerIndexes: getLayers(bar.series.id, line.series.id),
            });
            expect(getTooltipHeader(hovered, registry)?.item.data).toBe(bar.data);
            expect(hovered.map((item) => get(item.data, 'x'))).toEqual([150, 150]);
        }
    });

    test('aligns the line with a plugin header backed by a custom field', async () => {
        const plugin = defineSeriesPlugin<SamplePluginTypes>(samplePlugin);
        const line = await prepareLine(linePoints);
        const sample = {
            series: {type: samplePlugin.type, id: 'sample'},
            point: {at: 100, amount: 20, caption: 'Orders'},
            x: 100,
            y: 20,
        };
        const hovered = getClosestPoints({
            registry: createSeriesRegistry([plugin]),
            ...BOUNDS,
            position: [160, 20],
            shapesBySeriesType: lookupData([sample, ...line]),
        });
        expect(hovered.find((item) => item.series.type === 'line')?.data).toMatchObject({x: 100});
    });

    test.each(['chunks', 'xLookupPoints'])(
        'aligns custom %s to the winning scatter point',
        async (strategy) => {
            const data = [100, 110].map((at) => ({at, amount: 20, caption: 'Orders'}));
            const [series] = samplePlugin.series.prepare({
                ...seriesArgs,
                series: [{type: samplePlugin.type, data}],
            });
            const points = data.map((point) => ({
                series,
                data: point,
                caption: point.caption,
                distance: 50,
            }));
            const getChunkAtX = (matches: (point: (typeof data)[number]) => boolean) =>
                points.find((p) => matches(p.data));
            const plugin = defineSeriesPlugin<SamplePluginTypes>({
                ...samplePlugin,
                tooltip: {
                    ...samplePlugin.tooltip,
                    prepareData: () => {
                        if (strategy === 'chunks') {
                            return {chunks: [{...points[1], closest: true, getChunkAtX}]};
                        }
                        return {
                            xLookupPoints: points.map((p) => ({
                                ...p,
                                x: p.data.at,
                                y0: 20,
                                y1: 20,
                            })),
                        };
                    },
                },
            });
            const scatter = await prepareScatter([{x: 100, y: 100, radius: 25}]);
            const hovered = getClosestPoints({
                registry: createSeriesRegistry([plugin]),
                ...BOUNDS,
                position: [110, 100],
                shapesBySeriesType: new Map<string, object[]>([
                    [samplePlugin.type, [{}]],
                    ['scatter', scatter],
                ]),
            });
            expect(hovered.find((item) => getId(item) === series.id)?.data).toBe(data[0]);
        },
    );

    test('keeps the line and scatter rows aligned when the active series changes', async () => {
        const [line] = await prepareLine([
            [150, 300],
            [170, 250],
        ]);
        const scatter = await prepareScatter([
            {x: 150, y: 100, radius: 25},
            {x: 170, y: 20},
        ]);
        const shapesBySeriesType = lookupData([line, ...scatter]);
        for (const [y, expected] of [
            [100, 150],
            [250, 170],
        ]) {
            const hovered = getClosestPoints({
                registry,
                ...BOUNDS,
                position: [170, y],
                shapesBySeriesType,
            });
            expect(get(getTooltipHeader(hovered, registry)?.item.data, 'x')).toBe(expected);
            expect(hovered.map((item) => get(item.data, 'x'))).toEqual([expected, expected]);
        }
    });

    test.each(['line', 'bar-x'])(
        'uses the point and header of the upper %s layer when a marker overlaps a bar',
        async (upper) => {
            const series = prepareBarXSeries({
                ...seriesArgs,
                series: [{type: 'bar-x', name: 'Bar', grouping: false, data: [{x: 150, y: 350}]}],
            });
            const [bar] = await prepareBarXData({...prepareArgs, series, seriesOptions: {}});
            const [line] = await prepareLine(
                [
                    [150, 300],
                    [170, 100],
                ],
                {marker: {enabled: true, radius: 5}},
            );
            const lineOnTop = upper === 'line';
            const hovered = getClosestPoints({
                registry,
                ...BOUNDS,
                position: [170, 100],
                shapesBySeriesType: lookupData([bar, line]),
                layerIndexes: lineOnTop
                    ? getLayers(bar.series.id, line.series.id)
                    : getLayers(line.series.id, bar.series.id),
            });
            const expected = lineOnTop ? line.points[1].data : bar.data;
            const active = hovered.filter((item) => item.closest);
            expect(active).toHaveLength(1);
            expect(active[0].data).toBe(expected);
            expect(getTooltipHeader(hovered, registry)?.item.data).toBe(expected);
        },
    );

    test('does not let a distant lookup series inherit the hit of another lookup series', async () => {
        const area = getArea(
            [
                [148, 100],
                [152, 100],
            ],
            50,
        );
        const [line] = await prepareLine([
            [0, 300],
            [300, 300],
        ]);
        // The pointer is 2px outside the line stroke and 1px outside the scatter marker.
        const scatter = await prepareScatter([{x: 150, y: 290, radius: 1}]);
        const active = getActive([area, line, ...scatter], [150, 292]);
        expect(getId(active)).toBe(scatter[0].point.series.id);
        expect(active.data).toBe(scatter[0].point.data);
    });

    test('prefers the upper layer among lookup series containing the pointer', async () => {
        const area = getArea(
            [
                [0, 200],
                [300, 200],
            ],
            400,
        );
        const [line] = await prepareLine(
            [
                [0, 250],
                [300, 250],
            ],
            {lineWidth: 4},
        );
        const scatter = await prepareScatter([{x: 150, y: 250, radius: 3}]);
        const scatterId = scatter[0].point.series.id;
        const position: [number, number] = [150, 251];
        const data = [area, ...scatter, line];
        expect(getId(getActive(data, position, getLayers('area', scatterId, line.series.id)))).toBe(
            line.series.id,
        );
        expect(getId(getActive(data, position, getLayers('area', line.series.id, scatterId)))).toBe(
            scatterId,
        );
        expect(getId(getActive(data, position, getLayers(line.series.id, scatterId, 'area')))).toBe(
            'area',
        );
    });

    test('ignores a nearer chunk with a disabled tooltip', async () => {
        const line = await prepareLine(linePoints);
        const hidden = await prepareScatter([{x: 200, y: LINE_Y - 10}], {
            tooltip: {enabled: false},
        });
        expect(getId(getActive([...line, ...hidden], [200, LINE_Y - 8]))).toBe(line[0].series.id);
    });

    test('selects the area containing the pointer instead of a distant scatter point', async () => {
        const area = getArea(
            [
                [0, 200],
                [300, 200],
            ],
            LINE_Y,
        );
        const scatter = await prepareScatter([{x: 150, y: 170}]);
        expect(getId(getActive([area, ...scatter], [150, 250]))).toBe('area');
        expect(getId(getActive([area, ...scatter], [150, 172]))).toBe(scatter[0].point.series.id);
    });

    test('strokes only the upper line of the area', async () => {
        const area = getArea(
            [
                [100, 150],
                [200, 150],
            ],
            300,
            20,
        );
        const scatter = await prepareScatter([{x: 95, y: 250, radius: 1}]);
        // 5px left of the area side: the side is not stroked.
        expect(getId(getActive([area, ...scatter], [95, 250]))).toBe(scatter[0].point.series.id);
        // 5px above the upper line: inside its stroke.
        expect(getId(getActive([area, ...scatter], [150, 145]))).toBe('area');
    });

    test('strokes both boundaries of the area range', async () => {
        const areaRange = getAreaRange(
            [
                [100, 300, 150],
                [200, 300, 150],
            ],
            20,
        );
        const scatter = await prepareScatter([{x: 150, y: 305, radius: 1}]);
        const layers = getLayers(scatter[0].point.series.id, 'area-range');
        // 5px below the lower line: inside its stroke.
        expect(getId(getActive([areaRange, ...scatter], [150, 305], layers))).toBe('area-range');
        // 5px left of the side: not stroked.
        const beside = await prepareScatter([{x: 95, y: 200, radius: 1}]);
        expect(getId(getActive([areaRange, ...beside], [95, 200], layers))).toBe(
            beside[0].point.series.id,
        );
    });

    test('prefers the upper layer when several shapes contain the pointer', async () => {
        const area = getArea(
            [
                [0, 200],
                [300, 200],
            ],
            LINE_Y + 50,
        );
        const onArea = await prepareScatter([{x: 150, y: LINE_Y}]);
        const bar = getBarY([{x: 100, y: LINE_Y - 10, width: 100, height: 20}]);
        const data = [...bar, ...onArea, area];
        const position: [number, number] = [150, LINE_Y];
        const scatterId = onArea[0].point.series.id;
        const getWinner = (...ids: string[]) => getId(getActive(data, position, getLayers(...ids)));
        expect(getWinner('bar', scatterId, 'area')).toBe('area');
        expect(getWinner('area', 'bar', scatterId)).toBe(scatterId);
        expect(getWinner(scatterId, 'area', 'bar')).toBe('bar');
    });

    test('preserves the cluster payload of a hovered cluster marker', async () => {
        const [line] = await prepareLine(linePoints);
        const clustered = await prepareScatter(
            [
                {x: 150, y: SCATTER_Y, custom: 'a'},
                {x: 152, y: SCATTER_Y, custom: 'b'},
            ],
            {cluster: {enabled: true, minimumClusterSize: 2, marker: {radius: 12}}},
        );
        expect(clustered).toHaveLength(1);
        const active = getActive([line, ...clustered], [160, SCATTER_Y]);
        expect(active.data).toBe(clustered[0].point.data);
        expect((active.data as ScatterClusterData).cluster?.points.map((p) => p.custom)).toEqual([
            'a',
            'b',
        ]);
    });

    test('does not expose internal tooltip selection fields', async () => {
        const line = await prepareLine(linePoints);
        const scatter = await prepareScatter(scatterPoints);
        const hovered = getClosestPoints({
            registry,
            position: [200, LINE_Y],
            shapesBySeriesType: lookupData([...line, ...scatter]),
            layerIndexes: new Map(),
            ...BOUNDS,
        });
        expect(hovered.every((item) => !('distance' in item) && !('getChunkAtX' in item))).toBe(
            true,
        );
    });
});

describe('getClosestPoints geometry', () => {
    test('measures stepped lines and returns an original point', async () => {
        const line = await prepareLine(
            [
                [100, 100],
                [200, 300],
            ],
            {interpolation: {type: 'step', position: 'after'}},
        );
        const scatter = await prepareScatter([{x: 150, y: 210, radius: 1}]);
        const data = [...line, ...scatter];

        // The horizontal step wins where the straight chord would be far away.
        const active = getActive(data, [180, 100]);
        expect(getId(active)).toBe(line[0].series.id);
        expect(active.data).toBe(line[0].points[1].data);
        // The vertical step also wins, but the space at the former chord is empty.
        expect(getId(getActive(data, [200, 250]))).toBe(line[0].series.id);
        expect(getId(getActive(data, [150, 200]))).toBe(scatter[0].point.series.id);
    });

    test.each<LineSeries['interpolation']>([
        undefined,
        {type: 'step', position: 'before'},
        {type: 'step', position: 'after'},
    ])('respects the line cap with interpolation %j', async (interpolation) => {
        const scatter = await prepareScatter([
            {x: 95, y: 300, radius: 1},
            {x: 205, y: 300, radius: 1},
        ]);
        const scatterId = scatter[0].point.series.id;
        const points: PixelPoint[] = [
            [100, 300],
            [100, 300],
            [200, 300],
            [200, 300],
        ];
        const butt = await prepareLine(points, {lineWidth: 20, linecap: 'butt', interpolation});
        const round = await prepareLine(points, {lineWidth: 20, linecap: 'round', interpolation});
        for (const x of [95, 205]) {
            expect(
                getId(
                    getActive(
                        [...butt, ...scatter],
                        [x, 300],
                        getLayers(scatterId, butt[0].series.id),
                    ),
                ),
            ).toBe(scatterId);
            expect(
                getId(
                    getActive(
                        [...round, ...scatter],
                        [x, 300],
                        getLayers(scatterId, round[0].series.id),
                    ),
                ),
            ).toBe(round[0].series.id);
        }
    });

    test('preserves the cap of a stepped run made of coincident points', async () => {
        const scatter = await prepareScatter([{x: 108, y: 308, radius: 0.1}]);
        const scatterId = scatter[0].point.series.id;
        for (const linecap of ['butt', 'round', 'square'] as const) {
            const line = await prepareLine(
                [
                    [100, 300],
                    [100, 300],
                ],
                {lineWidth: 20, linecap, interpolation: {type: 'step', position: 'after'}},
            );
            expect(
                getId(
                    getActive(
                        [...line, ...scatter],
                        [108, 308],
                        getLayers(scatterId, line[0].series.id),
                    ),
                ),
            ).toBe(linecap === 'square' ? line[0].series.id : scatterId);
        }
    });

    test('measures the size of line markers as they are drawn', async () => {
        // The marker symbol is drawn with `radius + borderWidth` and stroked: 16px outer radius.
        const line = await prepareLine([[150, 300]], {
            marker: {enabled: true, radius: 10, borderWidth: 4},
        });
        const scatter = await prepareScatter([{x: 150, y: 270, radius: 1}]);
        expect(getId(getActive([...line, ...scatter], [150, 286]))).toBe(line[0].series.id);
    });

    test('measures the contour of a square scatter marker', async () => {
        const line = await prepareLine(
            [
                [0, 300],
                [300, 300],
            ],
            {lineWidth: 1},
        );
        const scatter = await prepareScatter([{x: 150, y: 300, radius: 10}], {
            symbolType: 'square',
        });
        // A square of radius 10 has a half width of about 8.86px.
        expect(getId(getActive([...line, ...scatter], [161, 300]))).toBe(line[0].series.id);
        expect(getId(getActive([...line, ...scatter], [158, 300]))).toBe(
            scatter[0].point.series.id,
        );
    });

    test('selects the scatter marker containing the pointer over a nearer center', async () => {
        const line = await prepareLine([
            [0, 150],
            [300, 150],
        ]);
        const scatter = await prepareScatter([
            {x: 150, y: 152, radius: 1},
            {x: 155, y: 150, radius: 10},
        ]);
        const active = getActive([...line, ...scatter], [150, 150]);
        expect(active.data).toBe(scatter[1].point.data);
    });

    test('cuts out the rounded corners of bars', async () => {
        const scatter = await prepareScatter([{x: 126, y: 151, radius: 1}]);
        const bar = getBarX([{x: 100, y: 150, width: 100, height: 100}], {borderRadius: 40});
        const layers = getLayers(scatter[0].point.series.id, 'bar-x');
        expect(getId(getActive([...bar, ...scatter], [126, 151], layers))).toBe(
            scatter[0].point.series.id,
        );
        const square = getBarX([{x: 100, y: 150, width: 100, height: 100}]);
        expect(getId(getActive([...square, ...scatter], [126, 151], layers))).toBe('bar-x');
    });

    test('includes the border of horizontal bars drawn outside the rect', async () => {
        const scatter = await prepareScatter([{x: 150, y: 148, radius: 1}]);
        const bar = getBarY([{x: 100, y: 150, width: 100, height: 50}], {borderWidth: 4});
        const layers = getLayers(scatter[0].point.series.id, 'bar');
        expect(getId(getActive([...bar, ...scatter], [150, 148.5], layers))).toBe('bar');
        const plain = getBarY([{x: 100, y: 150, width: 100, height: 50}]);
        expect(getId(getActive([...plain, ...scatter], [150, 148.5], layers))).toBe(
            scatter[0].point.series.id,
        );
    });

    test('includes the value end padding of bars', async () => {
        const scatter = await prepareScatter([{x: 150, y: 149, radius: 20}]);
        const bar = getBarX([{x: 100, y: 150, width: 100, height: 100}], {valueEndPadding: 1});
        const layers = getLayers(scatter[0].point.series.id, 'bar-x');
        expect(getId(getActive([...bar, ...scatter], [150, 149.5], layers))).toBe('bar-x');
    });

    test('does not treat the hole of a donut as a hit', async () => {
        const scatter = await prepareScatter([{x: 150, y: 200, radius: 5}]);
        const pie = getPie({center: [150, 200], radius: 100, innerRadius: 70});
        const layers = getLayers(scatter[0].point.series.id, 'pie');
        expect(getId(getActive([pie, ...scatter], [150, 200], layers))).toBe(
            scatter[0].point.series.id,
        );
        expect(getId(getActive([pie, ...scatter], [150, 120], layers))).toBe('pie');
    });

    test('measures large interpolated lines', async () => {
        const points = Array.from({length: 30000}, (_, i): PixelPoint => [i / 100, 300]);
        const line = await prepareLine(points, {interpolation: {type: 'monotone'}});
        const scatter = await prepareScatter([{x: 150, y: 200}]);
        expect(getId(getActive([...line, ...scatter], [150, 299]))).toBe(line[0].series.id);
    });
});

describe('getClosestPoints with a single series type', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    test.each([{withExtraLayer: false}, {withExtraLayer: true}])(
        'reuses prepared lookup items without measuring mixed distances (extra layer: $withExtraLayer)',
        async ({withExtraLayer}) => {
            const spy = jest.spyOn(scatterPlugin.tooltip, 'prepareData');
            const scatter = await prepareScatter([{x: 10, y: 10}]);
            const shapesBySeriesType = new Map<string, readonly object[]>([['scatter', scatter]]);
            if (withExtraLayer) {
                registerSeriesPlugin({...linePlugin, tooltip: undefined});
                shapesBySeriesType.set('line', [{}]);
            }
            try {
                getClosestPoints({registry, ...BOUNDS, position: [20, 20], shapesBySeriesType});
                getClosestPoints({registry, ...BOUNDS, position: [21, 21], shapesBySeriesType});
            } finally {
                if (withExtraLayer) registerSeriesPlugin(linePlugin);
            }

            expect(spy).toHaveBeenCalledTimes(2);
            for (const [args] of spy.mock.calls) {
                expect(args.measureDistance).toBe(false);
                expect(args.data).toBe(scatter);
            }
        },
    );

    test('prefers the larger X at the midpoint regardless of input order', () => {
        const bars = getBarX([
            {x: 50, y: 50, width: 20, height: 100},
            {x: 150, y: 50, width: 20, height: 100},
        ]);
        const right = bars[1].data;
        expect(getActive(bars, [110, 75]).data).toBe(right);
        expect(getActive([...bars].reverse(), [110, 75]).data).toBe(right);
    });

    test('scatter still picks the marker containing the pointer over a nearer center', async () => {
        // The contour measurement is the exception to `measureDistance: false`.
        const scatter = await prepareScatter([
            {x: 150, y: 152, radius: 1},
            {x: 155, y: 150, radius: 10},
        ]);
        expect(getActive(scatter, [150, 150]).data).toBe(scatter[1].point.data);
    });

    test('selects a bar-y segment on its border next to the stack gap', () => {
        const bars = getBarY(
            [
                {x: 3, y: 50, width: 94, height: 20},
                {x: 104, y: 50, width: 94, height: 20},
            ],
            {borderWidth: 6},
        );
        expect(getActive(bars, [102, 60]).data).toBe(bars[1].data);
    });

    test('selects the last painted bar-y border where segment borders overlap', () => {
        const bars = getBarY(
            [
                {x: 3, y: 50, width: 94, height: 20},
                {x: 98, y: 50, width: 94, height: 20},
            ],
            {borderWidth: 6},
        );
        expect(getActive(bars, [99, 60]).data).toBe(bars[1].data);
    });

    test('follows the visible bar-y border at different heights of the same overlap', () => {
        const bars = getBarY([
            {x: 3, y: 50, width: 94, height: 20},
            {x: 98, y: 50, width: 94, height: 20},
        ]);
        bars[0].borderWidth = 10;
        bars[1].borderWidth = 2;

        expect(getActive(bars, [100, 50]).data).toBe(bars[1].data);
        expect(getActive(bars, [100, 60]).data).toBe(bars[0].data);
        expect(getActive(bars, [100, 70]).data).toBe(bars[1].data);
    });

    test('selects the hovered bar-y segment after a zero-width segment at the same X', () => {
        const bars = getBarY([
            {x: 100, y: 50, width: 0, height: 20},
            {x: 100, y: 50, width: 100, height: 20},
        ]);
        expect(getActive(bars, [150, 60]).data).toBe(bars[1].data);
    });

    test('keeps the first of several closest chunks', () => {
        const bars = getBarY([
            {x: 100, y: 50, width: 0, height: 20},
            {x: 100, y: 50, width: 0, height: 20},
        ]);
        expect(getActive(bars, [150, 60]).data).toBe(bars[0].data);
    });
});

describe('getClosestPoints with values that have no position on a logarithmic Y axis', () => {
    /** Data x is the pixel x. */
    async function prepareLogLine(name: string, points: PixelPoint[]) {
        const series = prepareLineSeries({
            ...seriesArgs,
            series: [{type: 'line', name, data: points.map(([x, y]) => ({x, y}))}],
        });
        const [line] = await prepareLineData({
            ...prepareArgs,
            yAxis: [{type: 'logarithmic', plotIndex: 0}] as PreparedYAxis[],
            yScale: [scaleLog().domain([1, 1000]).range([BOUNDS.boundsHeight, 0])],
            series,
            getCurveFactory,
        });
        return line;
    }

    function getRows(data: TestShape[], pointerX: number) {
        return getClosestPoints({
            registry,
            position: [pointerX, 200],
            shapesBySeriesType: lookupData(data),
            ...BOUNDS,
        }).map((item) => [get(item.series, 'name'), get(item.data, 'x'), Boolean(item.closest)]);
    }

    const zeros: PixelPoint[] = [
        [0, 0],
        [100, 0],
        [200, 0],
    ];

    test.each([
        {pointerX: 90, expected: [['drawn', 0, true]]},
        {pointerX: 110, expected: [['drawn', 210, true]]},
    ])(
        'a series with nothing drawn does not choose the column: $pointerX',
        async ({pointerX, expected}) => {
            const drawn = await prepareLogLine('drawn', [
                [0, 10],
                [210, 10],
            ]);
            const undrawn = await prepareLogLine('undrawn', [
                [90, 0],
                [110, 0],
            ]);

            expect(getRows([undrawn, drawn], pointerX)).toEqual(expected);
        },
    );

    test('a series with nothing drawn keeps a secondary row in the column of a drawn one', async () => {
        const drawn = await prepareLogLine('drawn', [
            [0, 10],
            [200, 10],
        ]);
        const undrawn = await prepareLogLine('undrawn', zeros);

        expect(getRows([undrawn, drawn], 110)).toEqual([
            ['drawn', 200, true],
            ['undrawn', 200, false],
        ]);
    });

    test('a series with nothing drawn adds a row to a chunk of another series type', async () => {
        const undrawn = await prepareLogLine('undrawn', zeros);
        const scatter = await prepareScatter([{x: 200, y: 200}]);

        expect(getRows([undrawn, ...scatter], 100)).toEqual([
            ['scatter', 200, true],
            ['undrawn', 200, false],
        ]);
    });

    test('there are no chunks when nothing is drawn', async () => {
        const lines = [await prepareLogLine('a', zeros), await prepareLogLine('b', zeros)];

        expect(getRows(lines, 100)).toEqual([]);
        expect(getRows(lines.slice(0, 1), 100)).toEqual([]);
    });

    test('a zero of a partly drawn series is still active', async () => {
        const partlyDrawn = await prepareLogLine('partly drawn', [
            [0, 10],
            [100, 0],
            [200, 100],
        ]);
        const undrawn = await prepareLogLine('undrawn', zeros);
        const other = await prepareLogLine('other', [
            [0, 10],
            [200, 10],
        ]);

        expect(getRows([partlyDrawn], 100)).toEqual([['partly drawn', 100, true]]);
        expect(getRows([undrawn, partlyDrawn, other], 100)).toEqual([
            ['undrawn', 100, false],
            ['partly drawn', 100, true],
        ]);
    });
});
