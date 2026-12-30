import {withAxisData} from '~core/scales/__tests__/helpers';
import {prepare} from '~core/series/__tests__/fixtures/axis';
import {prepareAxisSeries} from '~core/series/axis-data';
import {builtInSeriesRegistry as registry} from '~core/series/seriesRegistry';

import {createScales} from '../../../hooks/useAxisScales';
import type {PreparedXAxis, PreparedYAxis} from '../../axes/types';
import {createXScale} from '../x-scale';
import {createYScale} from '../y-scale';

const axis = {
    type: 'linear',
    padding: {max: 0},
    startOnTick: false,
    endOnTick: false,
    plotIndex: 0,
    ticks: {},
    labels: {lineHeight: 12, padding: 4},
} as PreparedYAxis;

test.each([
    {values: [1000.2, 1000.4], expected: [1000, 1001]},
    {values: [1000.2, 1001.8], expected: [1000, 1002]},
])('datetime Y rounds interpolated bounds outward: $values', async ({values, expected}) => {
    const series = await prepare([
        {
            type: 'line',
            name: 'Times',
            data: [
                {x: 0, y: 1000},
                {x: 10, y: 1002},
            ],
        },
    ]);
    const scale = createYScale({
        axis: {...axis, type: 'datetime'},
        boundsHeight: 300,
        series: {...prepareAxisSeries(series, 'y', registry, axis), domainValues: values},
    });
    expect(scale?.domain().map(Number)).toEqual(expected);
});

test('datetime Y keeps explicit bounds when interpolated values are fractional', async () => {
    const series = await prepare([
        {
            type: 'line',
            name: 'Times',
            data: [
                {x: 0, y: 1000},
                {x: 10, y: 1003},
            ],
        },
    ]);
    expect(
        createYScale({
            axis: {...axis, type: 'datetime', min: 1001, max: 1002},
            boundsHeight: 300,
            series: {
                ...prepareAxisSeries(series, 'y', registry, axis),
                domainValues: [1000.2, 1002.8],
            },
        })
            ?.domain()
            .map(Number),
    ).toEqual([1001, 1002]);
});

describe.each(['bar-x', 'bar-y'] as const)('%s position axis', (type) => {
    test.each(['linear', 'datetime'] as const)(
        '%s uses the closest positions for edge padding in either data order',
        async (axisType) => {
            for (const positions of [
                [10, 50, 20],
                [10, 20, 50],
            ]) {
                const series = await prepare([
                    {
                        type,
                        name: 'Bars',
                        data: positions.map((value) =>
                            type === 'bar-x' ? {x: value, y: 1} : {x: 1, y: value},
                        ),
                    },
                ]);
                const positionAxis = {...axis, type: axisType};
                const scale =
                    type === 'bar-x'
                        ? createXScale({
                              axis: positionAxis,
                              series: prepareAxisSeries(series, 'x', registry, positionAxis),
                              boundsWidth: 600,
                          })
                        : createYScale({
                              axis: positionAxis,
                              series: prepareAxisSeries(series, 'y', registry, positionAxis),
                              boundsHeight: 600,
                          });
                expect(scale?.domain().map(Number)).toEqual([5, 55]);
            }
        },
    );
});

test.each(['bar-x', 'bar-y', 'area'] as const)(
    '%s preserves positive/negative baselines, explicit limits and zoom',
    async (type) => {
        const isHorizontal = type === 'bar-y';
        for (const values of [
            [20, 40],
            [-20, -40],
        ]) {
            const series = await prepare([
                {
                    type,
                    name: 'Values',
                    data: values.map((value, index) =>
                        isHorizontal ? {x: value, y: index} : {x: index, y: value},
                    ),
                },
            ]);
            const makeScale = (options = axis, zoom?: [number, number]) =>
                isHorizontal
                    ? createXScale({
                          axis: options,
                          boundsWidth: 600,
                          series: prepareAxisSeries(series, 'x', registry, options),
                          zoomStateX: zoom,
                      })
                    : createYScale({
                          axis: options,
                          boundsHeight: 300,
                          series: prepareAxisSeries(series, 'y', registry, options),
                          zoomStateY: zoom,
                      });
            expect(makeScale()?.domain()).toEqual(values[0] > 0 ? [0, 40] : [-40, 0]);
            expect(makeScale({...axis, min: -50, max: 50})?.domain()).toEqual([-50, 50]);
            expect(makeScale(axis, [-10, 10])?.domain()).toEqual([-10, 10]);
        }
    },
);

test('merges the baseline with extrema from other plugins', async () => {
    const series = await prepare([
        {
            type: 'line',
            name: 'Line',
            data: [
                {x: 0, y: 100},
                {x: 1, y: 200},
            ],
        },
        {
            type: 'bar-x',
            name: 'Bars',
            data: [
                {x: 0, y: 20},
                {x: 1, y: 40},
            ],
        },
    ]);
    expect(
        createYScale({
            axis,
            boundsHeight: 300,
            series: prepareAxisSeries(series, 'y', registry, axis),
        })?.domain(),
    ).toEqual([0, 200]);
});

test('keeps stack domains separate across axes and honors visibility and the all-hidden fallback', async () => {
    const series = await prepare([
        {
            type: 'bar-x',
            name: 'First',
            stacking: 'normal',
            stackId: 'shared',
            data: [{x: 0, y: 20}],
        },
        {
            type: 'bar-x',
            name: 'Second',
            stacking: 'normal',
            stackId: 'shared',
            data: [{x: 0, y: 30}],
        },
        {
            type: 'bar-x',
            name: 'Other axis',
            stacking: 'normal',
            stackId: 'shared',
            yAxis: 2,
            data: [{x: 0, y: -100}],
        },
    ]);
    const makeDomains = () =>
        createScales(
            withAxisData({
                boundsWidth: 600,
                boundsHeight: 300,
                series,
                xAxis: null,
                yAxis: [axis, {...axis, position: 'right' as const}, {...axis, plotIndex: 1}],
                split: {plots: [], gap: 0},
            }),
        ).yScale.map((scale) => scale?.domain());
    expect(makeDomains()).toEqual([[0, 50], undefined, [-100, 0]]);
    series[1].visible = false;
    expect(makeDomains()).toEqual([[0, 20], undefined, [-100, 0]]);
    series[0].visible = false;
    expect(makeDomains()).toEqual([[0, 50], undefined, [-100, 0]]);
});

test('preserves Y indices when a right axis precedes the primary and has no data', async () => {
    const series = await prepare([
        {type: 'line', name: 'First', yAxis: 1, data: [{x: 0, y: 5}]},
        {type: 'line', name: 'Second', yAxis: 2, data: [{x: 0, y: 20}]},
    ]);
    const yAxis: PreparedYAxis[] = [
        {...axis, position: 'right', min: 100, max: 200},
        {...axis, position: 'left', min: 0, max: 10},
        {...axis, plotIndex: 1},
    ];
    const {yScale} = createScales(
        withAxisData({
            series,
            yAxis,
            xAxis: null,
            boundsWidth: 600,
            boundsHeight: 300,
            split: {plots: [], gap: 0},
        }),
    );
    expect(yScale.map((scale) => scale?.domain())).toEqual([undefined, [0, 10], [20, 20]]);
});

test('keeps the range-slider X domain stable across visibility and range changes', async () => {
    const series = await prepare([
        {
            type: 'bar-y',
            name: 'Visible',
            data: [
                {x: 20, y: 0},
                {x: 30, y: 1},
            ],
        },
        {
            type: 'bar-y',
            name: 'Hidden',
            visible: false,
            data: [
                {x: 100, y: 0},
                {x: 200, y: 1},
            ],
        },
    ]);
    const options = {
        boundsWidth: 600,
        boundsHeight: 300,
        series,
        xAxis: axis as unknown as PreparedXAxis,
        yAxis: [],
        split: {plots: [], gap: 0},
    };
    expect(createScales(withAxisData(options)).xScale?.domain()).toEqual([0, 30]);
    expect(
        createScales(
            withAxisData({...options, rangeSliderState: {min: 10, max: 20}}),
        ).xScale?.domain(),
    ).toEqual([10, 20]);
    expect(
        createScales(withAxisData({...options, sliderSeries: [series[0]]})).xScale?.domain(),
    ).toEqual([0, 200]);
});

test.each(['bar-x', 'area', 'waterfall'] as const)(
    '%s preserves positive logarithmic headroom without introducing zero',
    async (type) => {
        const series = await prepare([
            {
                type,
                name: 'Values',
                data: [
                    {x: 0, y: 10},
                    {x: 1, y: 100},
                ],
            },
        ]);
        const options = {...axis, type: 'logarithmic' as const};
        const domain = createYScale({
            axis: options,
            boundsHeight: 300,
            series: prepareAxisSeries(series, 'y', registry, options),
        })?.domain();
        expect(domain).toEqual([1, type === 'waterfall' ? 110 : 100]);
        expect(
            createYScale({
                axis: {...options, min: 5},
                boundsHeight: 300,
                series: prepareAxisSeries(series, 'y', registry),
            })?.domain()[0],
        ).toBe(5);
    },
);
