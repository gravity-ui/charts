import {prepareLegendSymbol} from '@gravity-ui/charts/core';
import {scaleBand, scaleLinear} from 'd3-scale';
import {createSeriesRegistry} from '~core/series/seriesRegistry';
import {getClosestPoints} from '~core/utils/get-closest-data';

import {getMeasureValue} from '../../../src/components/Tooltip/DefaultTooltipContent/utils';
import {boxplotPlugin} from '../src';
import {tooltip} from '../src/interaction';
import {prepareData} from '../src/layout';
import type {BoxplotSeriesOptions} from '../src/public-types';
import type {PreparedSeries} from '../src/types';

const point = Object.freeze({x: 0, low: 1, q1: 2, median: 3, q3: 4, high: 5, outliers: [6]});
const categories = ['A', 'B'];
const registry = createSeriesRegistry([boxplotPlugin]);

function makeSeries(id: string): PreparedSeries {
    return {
        type: 'boxplot',
        id,
        name: id,
        visible: true,
        color: 'red',
        custom: undefined,
        cursor: null,
        legend: {enabled: true, groupId: id, itemText: id, symbol: prepareLegendSymbol({})},
        tooltip: undefined,
        data: [point],
        categories,
        dataLabels: {},
        borderRadius: 100,
        yAxis: 0,
    };
}

function layout(width: number, series: PreparedSeries[], options: BoxplotSeriesOptions = {}) {
    const boxplot = {barMaxWidth: 100, ...options};
    return prepareData({
        series,
        seriesOptions: {boxplot},
        boundsWidth: width,
        boundsHeight: 100,
        xScale: scaleBand<string>().domain(categories).range([0, width]),
        yScale: [
            scaleLinear().domain([0, 10]).range([100, 0]),
            scaleLinear().domain([0, 20]).range([100, 0]),
        ],
    });
}

it('groups boxes across Y axes and retains slots for missing points', async () => {
    const first = makeSeries('a');
    const second = makeSeries('b');
    second.yAxis = 1;
    second.data = [point, {...point, x: 'B'}];
    const {
        renderData: [a, b, c],
    } = await layout(400, [first, second]);
    expect(a.rect.x + a.rect.width).toBeLessThanOrEqual(b.rect.x);
    expect(a.x + b.x).toBe(200);
    expect(c.x - b.x).toBe(200);
    const {
        renderData: [only],
    } = await layout(400, [second]);
    expect(only.x).toBe(100);
    expect(only.rect.width).toBe(100);
});

it.each([
    [0, 0.1],
    [-1, 0.1],
    [1, 0.1],
    [200, 1],
])('skips a collapsed band (width %i, padding %f)', async (width, padding) => {
    const {renderData} = await layout(width, [makeSeries('a')], {groupPadding: padding});
    expect(renderData).toEqual([]);
});

it('bounds minimum widths and radii by subpixel slots', async () => {
    const {renderData} = await layout(4, [makeSeries('a'), makeSeries('b')]);
    const [a, b] = renderData;
    expect(a.rect.width).toBe(0.5);
    expect(a.borderWidth).toBe(0);
    expect(a.rect.borderRadius[0]).toBe(a.rect.width / 2);
    expect(a.x + a.rect.width / 2).toBeLessThanOrEqual(b.x - b.rect.width / 2);
});

it('uses the rounded contour, including the stroke, for tooltip distances', async () => {
    const {renderData} = await layout(400, [makeSeries('a')]);
    const [box] = renderData;
    const distance = (x: number, y: number) =>
        tooltip?.prepareData({
            data: renderData,
            position: [x, y],
            boundsWidth: 400,
            boundsHeight: 100,
            measureDistance: true,
        }).xLookupPoints?.[0].distance;
    expect(distance(box.x - box.rect.width / 2, box.y.q3)).toBeGreaterThan(0);
    expect(distance(box.x - box.rect.width / 2, box.y.median)).toBe(0);
});

it.each([
    [undefined, 50],
    ['200%', 100],
    ['12px', 12],
    [0, 0],
])('limits the cap width %s to the available box', async (capWidth, expected) => {
    const {
        renderData: [box],
    } = await layout(400, [makeSeries('a')], {whiskers: {capWidth}});
    const caps = box.whiskers.filter(({start, end}) => start[1] === end[1]);
    expect(caps.map(({start, end}) => end[0] - start[0])).toEqual(
        expected ? [expected, expected] : [],
    );
});

it.each(['q1', 'q3'] as const)(
    'keeps a visible median at %s on a narrow rounded box',
    async (quartile) => {
        const series = makeSeries('a');
        series.data = [{...point, median: point[quartile]}];
        const {
            renderData: [box],
        } = await layout(40, [series]);
        expect(box.median.end[0] - box.median.start[0]).toBeGreaterThanOrEqual(box.median.width);
        expect(box.median.start[1]).toBe(box.y[quartile]);
    },
);

it.each([12, 100])('fits a %i px border into the available slots', async (borderWidth) => {
    const {
        renderData: [left, right],
    } = await layout(120, [makeSeries('a'), makeSeries('b')], {
        groupPadding: 0,
        barPadding: 0,
        borderWidth,
    });
    const half = (left.rect.width + left.borderWidth) / 2;
    expect(left.rect.width).toBeGreaterThan(0);
    expect(left.x - half).toBeGreaterThanOrEqual(0);
    expect(left.x + half).toBeLessThanOrEqual(right.x - half);
    expect(right.x + half).toBeLessThanOrEqual(60);
});

it.each([false, true])(
    'chooses the same box across a missing X column (reversed input: %s)',
    async (reverse) => {
        const series = makeSeries('boxes');
        series.categories = ['A', 'B', 'C'];
        series.data = [0, 2].map((x) => ({...point, x}));
        if (reverse) {
            series.data.reverse();
        }
        const bounds = {boundsWidth: 300, boundsHeight: 200};
        const {renderData} = await prepareData({
            ...bounds,
            series: [series],
            seriesOptions: {},
            xScale: scaleBand<string>()
                .domain([...series.categories])
                .range([0, 300]),
            yScale: [scaleLinear().domain([0, 10]).range([200, 0])],
        });
        const line = {
            lineWidth: 2,
            linecap: 'round',
            markers: [],
            getSegments: () => [],
            points: [{x: 150, y: 190, data: {x: 1, y: 0.5}, series: {type: 'line', id: 'target'}}],
        };
        const hovered = getClosestPoints({
            ...bounds,
            position: [199, 140],
            registry,
            shapesBySeriesType: new Map<string, object[]>([
                ['boxplot', renderData],
                ['line', [line]],
            ]),
        });
        expect(hovered.find((item) => item.closest)?.data).toEqual({...point, x: 2});
        expect(hovered).toContainEqual(expect.objectContaining({series: line.points[0].series}));
        expect(
            getMeasureValue({
                registry,
                data: hovered,
                xAxis: {type: 'category', categories: [...series.categories]},
            })?.formattedValue,
        ).toBe('C');
    },
);

it('keeps the shared tooltip on the outlier category across a band boundary', async () => {
    const series = makeSeries('b');
    series.data = [
        {...point, outliers: [9]},
        {...point, x: 1, outliers: []},
    ];
    const {renderData} = await layout(40, [makeSeries('a'), series], {
        outliers: {marker: {radius: 8}},
    });
    const hovered = getClosestPoints({
        registry,
        boundsWidth: 40,
        boundsHeight: 100,
        position: [21, 10],
        shapesBySeriesType: new Map([['boxplot', renderData]]),
    });
    expect(hovered.find((item) => item.closest)).toMatchObject({data: {x: 0}, outlierIndex: 0});
    expect(hovered).toHaveLength(2);
});

it('keeps the topmost matching outlier with partial marker options and zero stroke widths', async () => {
    const series = makeSeries('a');
    series.data = [{...point, outliers: [8, 8, 9]}];
    const {renderData} = await layout(400, [series], {
        borderWidth: 0,
        median: {lineWidth: 0},
        outliers: {marker: {symbol: 'diamond'}},
    });
    const [box] = renderData;
    expect(box.borderWidth).toBe(0);
    expect(box.median.width).toBe(0);
    expect(box.marker.radius).toBe(3);
    const lookup = (x: number, y: number) =>
        tooltip?.prepareData({
            data: renderData,
            position: [x, y],
            boundsWidth: 400,
            boundsHeight: 100,
            measureDistance: true,
        }).xLookupPoints?.[0];
    const y = box.outliers[0];
    expect(lookup(box.x, y)).toMatchObject({outlierIndex: 1, distance: 0});
    const outside = lookup(box.x + 2, y + 2);
    expect(outside?.distance).toBeGreaterThan(0);
    expect(outside?.outlierIndex).toBeUndefined();
});
