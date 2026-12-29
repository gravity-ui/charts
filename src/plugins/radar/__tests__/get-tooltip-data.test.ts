import type {PreparedLegendOptions} from '~core/series/types';
import * as tooltipHelpers from '~core/utils/tooltip-helpers';

import {getTooltipData} from '../get-tooltip-data';
import {prepareRadarData} from '../prepare-data';
import {prepareRadarSeries} from '../prepare-radar-series';

const bounds = {boundsWidth: 200, boundsHeight: 200};
const categories = ['North', 'East', 'South', 'West'].map((key) => ({key, maxValue: 10}));

async function prepare(...values: number[][]) {
    const series = prepareRadarSeries({
        series: values.map((row) => ({
            type: 'radar',
            categories: categories.slice(0, row.length),
            data: row.map((value) => ({value})),
            dataLabels: {enabled: false},
        })),
        colors: ['red', 'blue', 'green'],
        legend: {enabled: false} as PreparedLegendOptions,
    });
    const data = await prepareRadarData({...bounds, series});
    const lookup = (position: [number, number]) =>
        getTooltipData({...bounds, data, position, measureDistance: true}).chunks ?? [];
    return {series, lookup, shapes: data[0].shapes};
}

afterEach(() => {
    jest.restoreAllMocks();
});

test('only hit shapes compete, but every series contributes its original point at the winning category', async () => {
    const {series, shapes, lookup} = await prepare([10, 10, 10, 10], [7, 6, 8, 9], [5, 4, 3, 2]);
    jest.spyOn(tooltipHelpers, 'isInsidePath').mockImplementation(
        ({path}) => path !== shapes[2].path,
    );

    // Just outside the third shape's east vertex, inside both larger shapes.
    const chunks = lookup([134, 100]);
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

test('breaks equal distances by series order, then category order', async () => {
    const {lookup} = await prepare([10, 10, 5, 5], [5, 5, 5, 5]);
    jest.spyOn(tooltipHelpers, 'isInsidePath').mockReturnValue(true);

    const center = lookup([100, 100]);
    expect(center.map((chunk) => chunk.closest)).toEqual([true, false]);
    expect(center[0]?.category).toBe(categories[2]);

    const coincident = lookup([100, 140]);
    expect(coincident.map((chunk) => chunk.closest)).toEqual([true, false]);
    expect(coincident[0]?.category).toBe(categories[2]);
});

test('requires a path hit within the radar radius and includes its boundary', async () => {
    const {lookup} = await prepare([10, 10, 10, 10]);
    const hit = jest.spyOn(tooltipHelpers, 'isInsidePath').mockReturnValue(true);

    expect(lookup([181, 100])).toEqual([]);
    expect(lookup([180, 100])[0]?.category).toBe(categories[1]);

    hit.mockReturnValue(false);
    expect(lookup([150, 150])).toEqual([]);
});

test('accepts a full-radius vertex after rounding its projected coordinates', async () => {
    const {lookup, shapes} = await prepare([10, 10, 10]);
    jest.spyOn(tooltipHelpers, 'isInsidePath').mockReturnValue(true);

    const vertex = shapes[0].points[1];
    expect(lookup(vertex.position)[0]?.data).toBe(vertex.data);
});
