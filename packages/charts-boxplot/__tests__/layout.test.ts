import {prepareLegendSymbol} from '@gravity-ui/charts/plugin';
import {scaleBand, scaleLinear} from 'd3-scale';

import {tooltip} from '../src/interaction';
import {prepareData} from '../src/layout';
import type {PreparedSeries} from '../src/types';

const point = Object.freeze({x: 0, low: 1, q1: 2, median: 3, q3: 4, high: 5, outliers: [6]});
const categories = ['A', 'B'];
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
function layout(
    width: number,
    series: PreparedSeries[],
    groupPadding = 0.1,
    capWidth: number | string = '50%',
) {
    return prepareData({
        series,
        seriesOptions: {boxplot: {groupPadding, barMaxWidth: 100, whiskers: {capWidth}}},
        boundsWidth: width,
        boundsHeight: 100,
        xScale: scaleBand<string>().domain(categories).range([0, width]),
        yScale: [scaleLinear().domain([0, 10]).range([100, 0])],
    });
}

it('retains the slot of missing boxes and recenters after hiding a series', async () => {
    const first = makeSeries('a');
    const second = makeSeries('b');
    second.data = [point, {...point, x: 'B'}];
    const {
        renderData: [a, b, c],
    } = await layout(400, [first, second]);
    expect(a.x + b.x).toBe(200);
    expect(c.x - b.x).toBe(200);
    expect(b.data).toBe(point);
    expect(b.outliers).toEqual([40]);
    expect(b.radius).toBe(10);
    const cap = b.whiskers[1];
    expect(cap.end[0] - cap.start[0]).toBe(b.width / 2);
    const {
        renderData: [only],
    } = await layout(400, [second]);
    expect(only.x).toBe(100);
    expect(only.width).toBe(100);
});

it.each([
    [0, 0.1],
    [-1, 0.1],
    [1, 0.1],
    [200, 1],
])('skips a collapsed band (width %i, padding %f)', async (width, padding) => {
    const {renderData} = await layout(width, [makeSeries('a')], padding);
    expect(renderData).toEqual([]);
});

it('bounds minimum widths and radii by subpixel slots', async () => {
    const {renderData} = await layout(4, [makeSeries('a'), makeSeries('b')]);
    const [a, b] = renderData;
    expect(a.width).toBe(0.5);
    expect(a.radius).toBe(a.width / 2);
    expect(a.x + a.width / 2).toBeLessThanOrEqual(b.x - b.width / 2);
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
    expect(distance(box.x - box.width / 2, box.y.q3)).toBeGreaterThan(0);
    expect(distance(box.x - box.width / 2, box.y.median)).toBe(0);
    expect(distance(box.x, box.outliers[0])).toBe(0);
});

it.each([
    ['200%', 100],
    ['12px', 12],
    [0, 0],
])('limits the cap width %s to the available box', async (capWidth, expected) => {
    const {
        renderData: [box],
    } = await layout(400, [makeSeries('a')], 0.1, capWidth);
    const caps = box.whiskers.filter(({start, end}) => start[1] === end[1]);
    expect(caps.map(({start, end}) => end[0] - start[0])).toEqual(
        expected ? [expected, expected] : [],
    );
});
