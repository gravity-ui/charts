/** @jest-environment jsdom */

import {scaleLinear, scaleLog, scaleOrdinal} from 'd3-scale';

import type {PreparedXAxis, PreparedYAxis} from '~core/axes/types';
import type {PreparedSplit} from '~core/layout/split-types';
import type {PreparedLegend, PreparedSeriesOptions} from '~core/series/types';
import {getTooltipData} from '~core/shapes/area/get-tooltip-data';
import {prepareAreaData} from '~core/shapes/area/prepare-data';
import {renderArea} from '~core/shapes/area/renderer';

import type {AreaSeries} from '../../../types';
import {getAreaAxisData} from '../domain';
import {prepareAreaSeries} from '../prepare-area-series';
import {getAreaProjectionArgs} from '../projection';

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

function prepare(seriesValues: (number | null)[][], extra: Partial<AreaSeries> = {}) {
    return prepareAreaData(
        getAreaProjectionArgs({
            series: prepareAreaSeries({
                colorScale: scaleOrdinal([] as string[], ['#000000']),
                colors: [],
                legend: {enabled: false} as PreparedLegend,
                series: seriesValues.map((values, index) => ({
                    type: 'area',
                    name: `Area ${index}`,
                    data: values.map((y, x) => ({x, y, annotation: {label: {text: `${y}`}}})),
                    marker: {enabled: true},
                    ...extra,
                })),
            }),
            xAxis: {type: 'linear'} as PreparedXAxis,
            xScale: scaleLinear()
                .domain([0, seriesValues[0].length - 1])
                .range([0, (seriesValues[0].length - 1) * 100]),
            yAxis: [{type: 'logarithmic', plotIndex: 0}] as PreparedYAxis[],
            yScale: [scaleLog().domain([1, 1000]).range([300, 0])],
            split: {plots: [{top: 0, height: 300}]} as unknown as PreparedSplit,
            isOutsideBounds: () => false,
        }),
    );
}

function getPaths(data: Awaited<ReturnType<typeof prepare>>) {
    const svg = document.createElementNS(SVG_NAMESPACE, 'svg');
    const plot = document.createElementNS(SVG_NAMESPACE, 'g');
    const labelsPlot = document.createElementNS(SVG_NAMESPACE, 'g');
    svg.append(plot, labelsPlot);
    renderArea({plot, labelsPlot}, data, {} as PreparedSeriesOptions, true);
    return Array.from(plot.querySelectorAll('path'), (path) => path.getAttribute('d'));
}

describe('area on a logarithmic Y axis', () => {
    test.each([
        {value: 0, nullMode: 'connect'},
        {value: -5, interpolation: {type: 'monotone'}},
    ] satisfies ({value: number} & Partial<AreaSeries>)[])(
        'the outline and the fill break at $value and its marks are omitted',
        async ({value, ...extra}) => {
            const [item] = await prepare([[10, 10, value, 100, 100]], {
                ...extra,
                dataLabels: {enabled: true},
            });
            const {data} = item.series;

            expect(getPaths([item])).toEqual([
                'M0,200L100,200M300,100L400,100',
                'M0,200L100,200L100,300L0,300ZM300,100L400,100L400,300L300,300Z',
            ]);
            expect(item.markers.map(({cx}) => cx)).toEqual([0, 100, 300, 400]);
            expect(item.svgLabels.map(({text}) => text)).toEqual(['10', '10', '100', '100']);
            expect(item.annotations.map(({x}) => x)).toEqual([0, 100, 300, 400]);
            expect(item.getHoverMarkers([{data: data[2], series: {id: item.id}}])).toEqual([]);

            const {xLookupPoints} = getTooltipData({
                data: [item],
                position: [200, 0],
                boundsWidth: 400,
                boundsHeight: 300,
                measureDistance: true,
            });
            expect(xLookupPoints?.map((point) => point.data)).toEqual(data);
            expect(xLookupPoints?.every(({distance}) => Number.isFinite(distance))).toBe(true);
        },
    );

    test('only an area with a drawn point can choose the tooltip column', async () => {
        const getSelectable = async (values: number[]) => {
            const {xLookupPoints} = getTooltipData({
                data: await prepare([values]),
                position: [100, 0],
                boundsWidth: 200,
                boundsHeight: 300,
                measureDistance: false,
            });
            return xLookupPoints?.map(({selectable}) => selectable);
        };

        expect(await getSelectable([0, -5, 0])).toEqual([false, false, false]);
        expect(await getSelectable([10, 0, 100])).toEqual([true, true, true]);
    });

    test.each(['linear', 'monotone'] as const)(
        'a gap in the bottom layer does not move the layer above it (%s)',
        async (type) => {
            const [bottom, upper] = await prepare(
                [
                    [90, 90, 90],
                    [10, 0, 10],
                ],
                {stacking: 'normal', interpolation: {type}},
            );

            expect(getPaths([bottom])[0]).toBe('M0,200ZM200,200Z');
            expect(upper.points.map(({y, y0}) => [y0, y])).toEqual([
                [200, 100],
                [300, 104.58],
                [200, 100],
            ]);
            expect(getPaths([upper])[0]).toMatch(/^M0,100L([^M]*L)?100,104\.58L([^M]*L)?200,100$/);
        },
    );

    describe.each(['linear', 'monotone'] as const)('a layer below with a gap (%s)', (type) => {
        // Offsets up to the axis minimum share the baseline, so only the tops tell the sides apart.
        test.each([
            {
                side: 'left',
                values: [
                    [10, 0, 10],
                    [null, 1, 1],
                ],
                tops: [
                    [0, 200],
                    [100, NaN],
                    [100, 300],
                    [200, 195.86],
                ],
                line: /^(M0,200Z)?M100,300L([^M]*L)?200,195\.86(M0,200Z)?$/,
            },
            {
                side: 'right',
                values: [
                    [10, 0, 10],
                    [1, 1, null],
                ],
                tops: [
                    [0, 195.86],
                    [100, 300],
                    [100, NaN],
                    [200, 200],
                ],
                line: /^M0,195\.86L([^M]*L)?100,300M200,200Z$/,
            },
        ])('only the $side side of a step is a gap', async ({values, tops, line}) => {
            const [, upper] = await prepare(values, {
                stacking: 'normal',
                interpolation: {type},
                dataLabels: {enabled: true},
            });

            expect(upper.points.map(({x, y}) => [x, y])).toEqual(tops);
            expect(getPaths([upper])[0]).toMatch(line);
            expect(upper.markers.map(({cx}) => cx)).toEqual([0, 100, 200]);
            expect(upper.svgLabels.map(({text}) => text)).toEqual(['10', '0', '10']);
            expect(upper.annotations.map(({x}) => x)).toEqual([0, 100, 200]);
            expect(
                upper.getHoverMarkers([{data: upper.series.data[1], series: {id: upper.id}}]),
            ).toMatchObject([{cx: 100, cy: 300}]);
        });

        test('each side of a step starts at its own total', async () => {
            const [, upper] = await prepare(
                [
                    [10, 1, 10],
                    [null, 1, 1],
                ],
                {stacking: 'normal', interpolation: {type}},
            );

            expect(upper.points.map(({x, y}) => [x, y])).toEqual([
                [0, 200],
                [100, 300],
                [100, 269.9],
                [200, 195.86],
            ]);
        });

        test('a gap on both sides is not doubled', async () => {
            const [, upper] = await prepare(
                [
                    [10, 0, 10],
                    [null, 1, null],
                ],
                {stacking: 'normal', interpolation: {type}},
            );

            expect(upper.points.map(({y}) => y)).toEqual([200, NaN, 200]);
        });
    });

    test('a zero in a stack keeps the offset of the series below it', async () => {
        const [, upper] = await prepare(
            [
                [90, 0, 90],
                [10, 10, 10],
            ],
            {stacking: 'normal'},
        );

        expect(upper.points.map(({y, y0}) => [y0, y])).toEqual([
            [200, 100],
            [200, 200],
            [200, 100],
        ]);
    });

    test.each([
        {values: [[10, 0, 100]], range: [0.2, 0.8], expected: []},
        // The upper layer is drawn; the gap below it must not stretch the domain to zero.
        {
            values: [
                [90, 90, 90],
                [10, 0, 10],
            ],
            range: [0, 2],
            expected: [10, 100],
        },
    ] satisfies {values: number[][]; range: [number, number]; expected: number[]}[])(
        'the domain of a zoomed smooth stack covers only drawn layers: $values',
        ({values, range, expected}) => {
            const {domainValues} = getAreaAxisData({
                series: values.map((ys) => ({
                    stacking: 'normal',
                    interpolation: {type: 'monotone'},
                    data: ys.map((y, x) => ({x, y})),
                })),
                axis: 'y',
                viewport: {x: {type: 'linear', range}, y: {type: 'logarithmic'}},
            });
            expect(domainValues.map((value) => Math.round(Number(value)))).toEqual(expected);
        },
    );
});
