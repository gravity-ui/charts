import {builtInSeriesRegistry as registry} from '~core/series/seriesRegistry';
import type {PreparedLegendOptions} from '~core/series/types';
import {getClosestPoints} from '~core/utils/get-closest-data';
import * as tooltipHelpers from '~core/utils/tooltip-helpers';

import {getTooltipData} from '../get-tooltip-data';
import {prepareRadarData} from '../prepare-data';
import {prepareRadarSeries} from '../prepare-radar-series';

const bounds = {boundsWidth: 200, boundsHeight: 200};

async function prepare(...values: number[][]) {
    const categories = values[0].map((_, index) => ({key: String(index), maxValue: 10}));
    const series = prepareRadarSeries({
        series: values.map((row) => ({
            type: 'radar',
            categories,
            data: row.map((value) => ({value})),
            dataLabels: {enabled: false},
        })),
        colors: ['red', 'blue', 'green'],
        legend: {enabled: false} as PreparedLegendOptions,
    });
    const data = await prepareRadarData({...bounds, series});
    const lookup = (position: [number, number]) =>
        getTooltipData({...bounds, data, position, measureDistance: true}).chunks ?? [];
    return {series, categories, lookup, radar: data[0]};
}

let hitTest: jest.SpiedFunction<typeof tooltipHelpers.isInsidePath>;

beforeEach(() => {
    hitTest = jest.spyOn(tooltipHelpers, 'isInsidePath').mockReturnValue(true);
});

afterEach(() => {
    jest.restoreAllMocks();
});

test('only hit shapes compete, but all series contribute their original points', async () => {
    const {series, categories, radar, lookup} = await prepare(
        [10, 10, 10, 10],
        [7, 6, 8, 9],
        [5, 4, 3, 2],
    );
    const inner = radar.shapes[2];
    hitTest.mockImplementation(({path}) => path !== inner.path);

    const [x, y] = inner.points[1].position;
    const chunks = lookup([x + 2, y]);
    expect(chunks.map((chunk) => [chunk.closest, chunk.distance])).toEqual([
        [false, undefined],
        [true, 0],
        [false, undefined],
    ]);
    series.forEach((item, index) => {
        expect(chunks[index]?.series).toBe(item);
        expect(chunks[index]?.data).toBe(item.data[1]);
        expect(chunks[index]?.category).toBe(categories[1]);
    });
});

test('breaks ties by series order, then category order', async () => {
    const {lookup, radar, categories} = await prepare([10, 10, 5, 5], [5, 5, 5, 5]);
    const sharedVertex = radar.shapes[0].points[2].position;
    for (const position of [radar.center, sharedVertex]) {
        const chunks = lookup(position);
        expect(chunks.map((chunk) => chunk.closest)).toEqual([true, false]);
        expect(chunks[0]?.category).toBe(categories[2]);
    }
});

test('keeps the first category at the center of a regular pentagon', async () => {
    const {lookup, radar, categories} = await prepare([10, 10, 10, 10, 10]);
    expect(lookup(radar.center)[0]?.category).toBe(categories[0]);
});

test('prefers the earlier of two equidistant neighbors of a disabled point', async () => {
    const {lookup, radar, series, categories} = await prepare(Array(12).fill(7));
    series[0].data[6].tooltip = {enabled: false};

    const position = radar.shapes[0].points[6].position;
    expect(lookup(position)[0]?.category).toBe(categories[5]);
});

test('a disabled series cannot take the active row from an enabled series', async () => {
    const {series, radar} = await prepare([10, 10, 5, 5], [5, 5, 5, 5]);
    series[0].tooltip = {enabled: false};
    const chunks = getClosestPoints({
        registry,
        ...bounds,
        position: radar.center,
        shapesBySeriesType: new Map([['radar', [radar]]]),
    });
    expect(chunks).toHaveLength(1);
    expect(chunks[0].closest).toBe(true);
    expect(chunks[0].data).toBe(series[1].data[0]);
});

test('point tooltip overrides take precedence over series settings', async () => {
    const {series, radar, lookup} = await prepare([4, 5, 6, 7], [3, 9, 10, 10]);
    series[0].tooltip = {enabled: false};
    series[0].data[2].tooltip = {enabled: true};
    series[1].data[0].tooltip = {enabled: false};
    const selected = lookup(radar.center).find((chunk) => chunk.closest);
    expect(selected?.data).toBe(series[0].data[2]);
});

test('rejects positions outside the radius or outside all shapes', async () => {
    const {lookup, radar} = await prepare([10, 10, 10, 10]);
    const [x, y] = radar.center;
    expect(lookup([x + radar.radius + 1, y])).toEqual([]);

    hitTest.mockReturnValue(false);
    expect(lookup(radar.center)).toEqual([]);
});

test('accepts a full-radius vertex after projection rounding', async () => {
    const {lookup, radar} = await prepare([10, 10, 10]);
    const vertex = radar.shapes[0].points[1];
    expect(lookup(vertex.position)[0]?.data).toBe(vertex.data);
});
