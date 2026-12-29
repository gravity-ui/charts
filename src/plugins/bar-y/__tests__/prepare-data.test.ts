/** @jest-environment jsdom */ // eslint-disable-line jsdoc/check-tag-names

import {scaleBand, scaleLinear, scaleLog, scaleOrdinal} from 'd3-scale';

import type {PreparedXAxis, PreparedYAxis} from '~core/axes/types';
import {getPreparedOptions} from '~core/series/prepare-options';
import {builtInSeriesRegistry as registry} from '~core/series/seriesRegistry';
import type {PreparedLegend} from '~core/series/types';
import type {ShapeLabels} from '~core/shapes/types';
import * as textUtils from '~core/utils/text';

import type {BarYSeries, ChartSeriesOptions} from '../../../types';
import {prepareBarYSeries} from '../prepare-bar-y-series';
import {filterBarYDataLabels, prepareBarYData} from '../prepare-data';
import {getBarYFillRect, getBarYRect} from '../utils';

const defaultSvgLabelObstacleCases = [
    {name: 'overlapping the visible top edge', y: 95, expectedCount: 0},
    {name: 'below the visible bottom edge', y: 106, expectedCount: 1},
];

interface PrepareOptions {
    height?: number;
    reversed?: boolean;
    logarithmic?: boolean;
    otherLayers?: ShapeLabels[];
    series?: Pick<
        BarYSeries,
        'barPadding' | 'borderWidth' | 'borderRadius' | 'dataLabels' | 'grouping'
    >;
    borderWidths?: readonly number[];
    seriesOptions?: ChartSeriesOptions['bar-y'];
}

async function prepare(
    values: number[],
    stacking: BarYSeries['stacking'],
    width = 400,
    options: PrepareOptions = {},
) {
    const height = options.height ?? 200;
    let domain = values.some((value) => value < 0) ? [-100, 100] : [0, 100];
    if (options.logarithmic) domain = [1, 100];
    const series = await prepareBarYSeries({
        series: values.map((x, index) => ({
            type: 'bar-y',
            name: String(index),
            stacking,
            ...options.series,
            borderWidth: options.borderWidths?.[index] ?? options.series?.borderWidth,
            data: [{x, y: 'A'}],
        })),
        colorScale: scaleOrdinal([] as string[], ['#000']),
        colors: [],
        legend: {enabled: false} as PreparedLegend,
        seriesOptions: {'bar-y': options.seriesOptions},
    });
    const data = await prepareBarYData({
        series,
        boundsWidth: width,
        boundsHeight: height,
        seriesOptions: getPreparedOptions({'bar-y': options.seriesOptions}, registry),
        xAxis: {type: options.logarithmic ? 'logarithmic' : 'linear'} as PreparedXAxis,
        xScale: (options.logarithmic ? scaleLog() : scaleLinear())
            .domain(domain)
            .range(options.reversed ? [width, 0] : [0, width]),
        yAxis: [{type: 'category', categories: ['A']}] as PreparedYAxis[],
        yScale: [scaleBand().domain(['A']).range([0, height])],
    });

    return filterBarYDataLabels(data, options.otherLayers ?? []);
}

describe('bar-y label placement', () => {
    beforeEach(() => {
        jest.spyOn(textUtils, 'createLabelMeasurer').mockReturnValue(async () => ({
            width: 40,
            height: 10,
            hangingOffset: 2,
        }));
    });
    afterEach(() => jest.restoreAllMocks());

    test.each(defaultSvgLabelObstacleCases)(
        'checks a default SVG label against an obstacle $name',
        async ({y, expectedCount}) => {
            const otherLayers: ShapeLabels[] = [
                {htmlLabels: [{x: 85, y, size: {width: 40, height: 1}, content: 'Other label'}]},
            ];
            const {svgLabels} = await prepare([20], undefined, 400, {
                series: {dataLabels: {enabled: true, padding: 5}},
                otherLayers,
            });

            expect(svgLabels).toHaveLength(expectedCount);
        },
    );

    test('places logarithmic labels at the value end', async () => {
        const {shapes, svgLabels} = await prepare([100], undefined, 400, {
            logarithmic: true,
            series: {dataLabels: {enabled: true, placement: 'auto', padding: 5}},
        });
        expect(svgLabels).toHaveLength(1);
        const bar = shapes[0];
        const label = svgLabels[0];
        expect(label.x + label.size.width).toBeCloseTo(bar.x + bar.width - 5);
        expect(label.x).toBeGreaterThan(bar.x);
    });

    test('formats outside-only percent labels with resolved shares', async () => {
        const {svgLabels} = await prepare([1, 3], 'percent', 400, {
            series: {
                dataLabels: {
                    enabled: true,
                    placement: ['outside'],
                    allowOverlap: true,
                    format: {
                        type: 'custom',
                        formatter: ({percentage}) => {
                            if (percentage === undefined) throw new Error('Missing percentage');
                            return percentage.toFixed(2);
                        },
                    },
                },
            },
        });
        expect(svgLabels.map((label) => label.text)).toEqual(['0.25', '0.75']);
    });
});

test('resolves corner radii without rounding both signed stack ends', async () => {
    const {shapes} = await prepare([20, -10, 30, -5], 'normal', 400, {
        series: {borderRadius: 3},
    });
    expect(shapes.map((shape) => shape.borderRadius)).toEqual([0, 0, 0, 3]);
    expect(getBarYRect(shapes[3]).borderRadius).toEqual([3, 0, 0, 3]);
});

test.each([undefined, 'normal'] as const)(
    'rounds the value end of a positive bar on a reversed axis with stacking=%s',
    async (stacking) => {
        const {shapes} = await prepare(stacking ? [10, 20] : [20], stacking, 400, {
            reversed: true,
            series: {grouping: Boolean(stacking), borderRadius: 5, borderWidth: 2},
        });
        const last = shapes[shapes.length - 1];
        expect(getBarYRect(last).borderRadius).toEqual([6, 0, 0, 6]);
        expect(getBarYFillRect(last).borderRadius).toEqual([4, 0, 0, 4]);
    },
);

const leadingZeroBorderCases = [
    {value: 10, zeroBorderWidth: 2},
    {value: -10, zeroBorderWidth: 4},
];

test.each(leadingZeroBorderCases)(
    'preserves the bordered segment at $value after a leading zero with border $zeroBorderWidth',
    async ({value, zeroBorderWidth}) => {
        const seriesOptions = {stackGap: 0};
        const {
            shapes: [standalone],
        } = await prepare([value], 'normal', 400, {
            series: {borderWidth: 2},
            seriesOptions,
        });
        const {shapes} = await prepare([0, value], 'normal', 400, {
            borderWidths: [zeroBorderWidth, 2],
            seriesOptions,
        });

        expect(shapes[1]).toMatchObject({x: standalone.x, width: standalone.width});
    },
);

describe('bar-y suppressed borders', () => {
    test.each<{name: string; options: PrepareOptions}>([
        {name: 'shared padding', options: {seriesOptions: {barPadding: 0.94}}},
        {
            name: 'series padding on a reversed axis',
            options: {series: {barPadding: 0.94}, reversed: true},
        },
        {name: 'width limit equal to two borders', options: {seriesOptions: {barMaxWidth: 16}}},
        {name: 'zero available height', options: {height: 0}},
        {
            name: 'group padding exceeds available space',
            options: {seriesOptions: {groupPadding: 2}},
        },
    ])('preserves unbordered stack geometry with $name', async ({options}) => {
        const values = [50, 25, -30, -15];
        const plain = await prepare(values, 'normal', 400, options);
        const bordered = await prepare(values, 'normal', 400, {
            ...options,
            series: {...options.series, borderWidth: 8},
        });
        expect(bordered.shapes).toHaveLength(values.length);
        bordered.shapes.forEach((shape, index) => {
            expect(shape.borderWidth).toBe(0);
            expect(shape.x).toBeCloseTo(plain.shapes[index].x);
            expect(shape.width).toBeCloseTo(plain.shapes[index].width);
        });
    });
});

describe('bar-y percentage', () => {
    test('keeps a segment visible when its width equals the stack gap', async () => {
        const {shapes} = await prepare([99, 1], 'percent', 100, {seriesOptions: {stackGap: 1}});
        expect(shapes[1].width).toBe(1);
    });

    test.each([200, 600].flatMap((width) => [1, 1e-14].map((unit) => ({width, unit}))))(
        'uses raw values at width $width and scale $unit',
        async ({width, unit}) => {
            const {shapes} = await prepare([unit, 3 * unit], 'percent', width);
            expect(shapes.map((item) => item.percentage)).toEqual([0.25, 0.75]);
            expect(shapes.map((item) => item.data.x)).toEqual([unit, 3 * unit]);
        },
    );

    test('returns zero shares and finite geometry for an empty total', async () => {
        const {shapes} = await prepare([0, 0], 'percent');
        expect(shapes.map((item) => item.percentage)).toEqual([0, 0]);
        expect(shapes.map((item) => item.width)).toEqual([0, 0]);
        expect(shapes.every((item) => Number.isFinite(item.x))).toBe(true);
    });

    test.each([undefined, 'normal'] as const)(
        'omits percentage with stacking=%s',
        async (stacking) => {
            const {shapes} = await prepare([1, 3], stacking);
            expect(shapes.map((item) => item.percentage)).toEqual([undefined, undefined]);
        },
    );
});
