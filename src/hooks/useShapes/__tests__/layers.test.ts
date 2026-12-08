/** @jest-environment jsdom */
import type {PreparedYAxis} from '~core/axes/types';
import {getPreparedOptions} from '~core/series/prepare-options';
import {getPreparedSeries} from '~core/series/prepareSeries';
import {getSeriesPlugin} from '~core/series/seriesRegistry';
import type {PreparedLegendOptions, PreparedSeries} from '~core/series/types';
import type {SeriesShapeData, ShapeLabels} from '~core/shapes/types';
import type {ChartSeries} from '~core/types';
import type {ZoomState} from '~core/zoom/types';

import {getShapes} from '..';

const rawSeries: ChartSeries[] = [
    {type: 'line', name: 'line1', data: [{x: 0, y: 1}]},
    {type: 'bar-x', name: 'bar1.1', stacking: 'normal', stackId: 'stack', data: [{x: 0, y: 2}]},
    {type: 'bar-x', name: 'bar1.2', stacking: 'normal', stackId: 'stack', data: [{x: 0, y: 3}]},
    {type: 'line', name: 'line2', data: [{x: 0, y: 4}]},
    {type: 'bar-x', name: 'bar2', data: [{x: 0, y: 5}]},
];

function prepare(seriesData = rawSeries) {
    return getPreparedSeries({
        seriesData,
        colors: ['red', 'blue'],
        seriesOptions: {},
        preparedLegend: {enabled: false} as PreparedLegendOptions,
    });
}

function createShape(): SeriesShapeData {
    return {htmlLabels: [], markers: [], annotations: [], getHoverMarkers: () => []};
}

function getShapeArgs(series: PreparedSeries[]) {
    return {
        series,
        boundsWidth: 400,
        boundsHeight: 200,
        clipPathId: 'plot',
        htmlLayout: null,
        seriesOptions: getPreparedOptions(),
        split: {plots: [], gap: 0},
        xAxis: null,
        yAxis: [],
    };
}

afterEach(() => jest.restoreAllMocks());

it('preserves independent lines and one bar group across interleaved raw series', async () => {
    const original = JSON.parse(JSON.stringify(rawSeries));
    const line = jest.spyOn(getSeriesPlugin('line').series, 'prepare');
    const bars = jest.spyOn(getSeriesPlugin('bar-x').series, 'prepare');
    const prepared = await prepare();

    expect(line.mock.calls.map(([args]) => args.series.map((s) => 'name' in s && s.name))).toEqual([
        ['line1'],
        ['line2'],
    ]);
    expect(bars.mock.calls.map(([args]) => args.series.map((s) => 'name' in s && s.name))).toEqual([
        ['bar1.1', 'bar1.2', 'bar2'],
    ]);
    expect(prepared.map((s) => s.name)).toEqual(['line1', 'bar1.1', 'bar1.2', 'bar2', 'line2']);
    expect(rawSeries).toEqual(original);
});

it('prepares upper layers first and preserves rendered keys, tooltip and layer order', async () => {
    const series = await prepare();
    const calls: {names: string[]; obstacles: string[]}[] = [];
    const shapeIds = new Map<ShapeLabels, string>();
    for (const type of ['line', 'bar-x']) {
        jest.spyOn(getSeriesPlugin(type).layers, 'prepareData').mockImplementation(async (args) => {
            calls.push({
                names: args.series.map((s) => s.name),
                obstacles: (args.otherLayers ?? []).map((layer) => shapeIds.get(layer)!),
            });
            const renderData = args.series.map((s) => {
                const data = {...createShape(), series: s};
                shapeIds.set(data, s.id);
                return data;
            });
            return {renderData};
        });
    }
    const {shapes, shapesBySeriesType, layerIndexes} = await getShapes(getShapeArgs(series));
    expect(calls).toEqual([
        {names: ['line2'], obstacles: []},
        {names: ['bar1.1', 'bar1.2', 'bar2'], obstacles: [series[4].id]},
        {names: ['line1'], obstacles: [series[4].id, series[1].id, series[2].id, series[3].id]},
    ]);
    expect(shapes.map((shape) => shape.key)).toEqual([series[0].id, 'bar-x', series[4].id]);
    expect(shapes.map((shape) => shape.props.namespace)).toEqual([
        `hover-markers-${series[0].id}`,
        'hover-markers-bar-x',
        `hover-markers-${series[4].id}`,
    ]);
    expect([...shapesBySeriesType]).toEqual([
        ['line', shapes[0].props.preparedData.concat(shapes[2].props.preparedData)],
        ['bar-x', shapes[1].props.preparedData],
    ]);
    expect(Object.fromEntries(layerIndexes)).toEqual({
        [series[0].id]: 0,
        [series[1].id]: 1,
        [series[2].id]: 1,
        [series[3].id]: 1,
        [series[4].id]: 2,
    });
});

it('keeps the legacy tooltip selection order and shape identity for grouped shapes', async () => {
    const series = await prepare([
        rawSeries[0],
        rawSeries[1],
        {
            type: 'scatter',
            name: 'Upper series',
            data: [
                {x: 0, y: 1},
                {x: 0, y: 2},
            ],
        },
    ]);
    const bottom = {...createShape(), series: series[0]};
    const middle = {...createShape(), series: series[1]};
    const top = [
        {series: series[2], x: 10},
        {series: series[2], x: 20},
    ];
    const renderGroup = {...createShape(), shapes: top};
    jest.spyOn(getSeriesPlugin('line').layers, 'prepareData').mockResolvedValue({
        renderData: [bottom],
    });
    jest.spyOn(getSeriesPlugin('bar-x').layers, 'prepareData').mockResolvedValue({
        renderData: [middle],
    });
    jest.spyOn(getSeriesPlugin('scatter').layers, 'prepareData').mockResolvedValue({
        renderData: renderGroup,
    });

    const {shapes, shapesBySeriesType} = await getShapes(getShapeArgs(series));
    expect([...shapesBySeriesType.keys()]).toEqual(['line', 'scatter', 'bar-x']);
    expect(shapes[2].props.preparedData[0]).toBe(renderGroup);
    expect(shapesBySeriesType.get('line')?.[0]).toBe(bottom);
    expect(shapesBySeriesType.get('bar-x')?.[0]).toBe(middle);
    expect(shapesBySeriesType.get('scatter')).toHaveLength(2);
    expect(shapesBySeriesType.get('scatter')?.[0]).toBe(top[0]);
    expect(shapesBySeriesType.get('scatter')?.[1]).toBe(top[1]);
});

interface ClipCase {
    name: string;
    type: 'line' | 'scatter' | 'bar-x' | 'pie';
    yAxis?: PreparedYAxis[];
    zoomState?: Partial<ZoomState>;
    isRangeSlider?: boolean;
    clip?: string;
}

it.each<ClipCase>([
    {name: 'line without bounds', type: 'line', clip: 'plot-horizontal'},
    {name: 'line with empty zoom', type: 'line', zoomState: {}, clip: 'plot-horizontal'},
    {name: 'line with zero min', type: 'line', yAxis: [{min: 0} as PreparedYAxis], clip: 'plot'},
    {
        name: 'line with max on another axis',
        type: 'line',
        yAxis: [{} as PreparedYAxis, {max: 10} as PreparedYAxis],
        clip: 'plot',
    },
    {name: 'line with X zoom', type: 'line', zoomState: {x: [0, 1]}, clip: 'plot'},
    {name: 'line with Y zoom', type: 'line', zoomState: {y: [[0, 1]]}, clip: 'plot'},
    {name: 'line preview without Y bounds', type: 'line', isRangeSlider: true, clip: 'plot'},
    {name: 'scatter without clipping', type: 'scatter'},
    {name: 'scatter preview', type: 'scatter', isRangeSlider: true, clip: 'plot'},
    {name: 'bar with default clipping', type: 'bar-x', clip: 'plot'},
    {name: 'pie without clipping', type: 'pie'},
])('selects clipping for $name', async ({type, yAxis = [], zoomState, isRangeSlider, clip}) => {
    const series = await prepare([
        type === 'pie'
            ? {type, data: [{name: 'slice', value: 1}]}
            : {type, name: 'series', data: [{x: 0, y: 1}]},
    ]);
    jest.spyOn(getSeriesPlugin(type).layers, 'prepareData').mockResolvedValue({
        renderData: [createShape()],
    });
    const {shapes} = await getShapes({
        ...getShapeArgs(series),
        yAxis,
        zoomState,
        isRangeSlider,
    });
    expect(shapes[0].props.clipPathId).toBe(clip);
});

it('skips layers with no prepared shapes even when they supply SVG labels', async () => {
    const series = await prepare([rawSeries[0]]);
    jest.spyOn(getSeriesPlugin('line').layers, 'prepareData').mockResolvedValue({
        renderData: [],
        svgLabels: [
            {
                text: 'Unused label',
                x: 10,
                y: 10,
                style: {fontSize: '12px'},
                size: {width: 80, height: 12},
                textAnchor: 'middle',
            },
        ],
    });

    const {shapes} = await getShapes(getShapeArgs(series));
    expect(shapes).toHaveLength(0);
});

it.each([
    [0, 200],
    [400, 0],
    [-1, 200],
    [400, -1],
])(
    'skips shape preparation without drawable space (%s × %s)',
    async (boundsWidth, boundsHeight) => {
        const series = await prepare();
        const line = jest.spyOn(getSeriesPlugin('line').layers, 'prepareData');
        const bars = jest.spyOn(getSeriesPlugin('bar-x').layers, 'prepareData');
        const result = await getShapes({
            ...getShapeArgs(series),
            boundsWidth,
            boundsHeight,
        });
        expect(result).toEqual({
            shapes: [],
            shapesBySeriesType: new Map(),
            layerIndexes: new Map(),
        });
        expect(line).not.toHaveBeenCalled();
        expect(bars).not.toHaveBeenCalled();
    },
);
