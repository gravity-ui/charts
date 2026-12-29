import {getAxisDomainValues, prepareAxisSeries} from '~core/series/axis-data';
import {builtInSeriesRegistry, getSeriesPlugin} from '~core/series/seriesRegistry';

import type {PreparedAxis} from '../../axes/types';
import {createXScale} from '../../scales/x-scale';
import type {ChartSeries} from '../../types';
import type {GetAxisDataArgs} from '../axis-contract';

it('groups contributions once per plugin, retaining series order, references and axis direction', () => {
    const registry = new Map(builtInSeriesRegistry);
    const line = getSeriesPlugin('line', registry);
    const getValues = jest.fn(({axis}: GetAxisDataArgs<unknown>) => ({
        domainValues: axis === 'x' ? [8, 12] : [],
    }));
    registry.set('line', {
        ...line,
        axes: {
            x: {baseline: 0, getData: getValues},
            y: {getData: getValues},
        },
    });
    const series: ChartSeries[] = [
        {type: 'line', name: 'First', data: [{x: 100, y: 1}]},
        {type: 'x-range', name: 'Range', data: [{x0: -10, x1: 20, y: 1}]},
        {type: 'line', name: 'Last', data: [{x: 200, y: 2}]},
    ];
    const viewport = {
        x: {type: 'linear' as const, range: [3, 9] as const},
        y: {type: 'linear' as const},
    };
    expect(getAxisDomainValues(series, 'x', {registry, viewport})).toEqual([8, 12, -10, 20]);
    expect(getValues).toHaveBeenCalledTimes(1);
    const args = getValues.mock.calls[0][0];
    expect(args.series[0]).toBe(series[0]);
    expect(args.series[1]).toBe(series[2]);
    expect(args.axis).toBe('x');
    expect(args.viewport).toBe(viewport);
    expect(prepareAxisSeries(series, 'x', registry).hasBaseline).toBe(true);
    expect(prepareAxisSeries(series, 'y', registry).hasBaseline).toBe(false);

    expect(getAxisDomainValues(series, 'y', {registry})).toEqual([1]);
    expect(
        createXScale({
            series: prepareAxisSeries([series[0]], 'x', registry),
            boundsWidth: 600,
            axis: {
                type: 'linear',
                padding: {max: 0},
                startOnTick: false,
                endOnTick: false,
            } as PreparedAxis,
        })?.domain(),
    ).toEqual([0, 12]);
});

it('keeps scalar fallback, missing values and non-axis exclusion', () => {
    const series: ChartSeries[] = [
        {type: 'line', name: 'Line', data: [{x: 1, y: null}, {x: 2, y: 5}, {x: 2}]},
        {type: 'pie', data: [{name: 'Slice', value: 100}]},
    ];
    expect(getAxisDomainValues(series, 'x', {registry: builtInSeriesRegistry})).toEqual([1, 2]);
    expect(getAxisDomainValues(series, 'y', {registry: builtInSeriesRegistry})).toEqual([
        null,
        5,
        undefined,
    ]);
});

it('accepts contributions exceeding the JavaScript function argument limit', () => {
    const data = Array.from({length: 150_000}, (_, x) => ({x0: x, x1: x + 1, y: 0}));
    const series: ChartSeries = {type: 'x-range', name: 'Intervals', data};
    const values = getAxisDomainValues([series], 'x', {registry: builtInSeriesRegistry});
    expect(values).toHaveLength(data.length + 1);
    expect(values[values.length - 1]).toBe(data.length);
});

it.each(['bar-x', 'area', 'bar-y'] as const)(
    '%s accepts stacked contributions exceeding the JavaScript function argument limit',
    (type) => {
        const data = Array.from({length: 150_000}, (_, index) => {
            const value = index % 2 === 0 ? index : -index;
            return type === 'bar-y' ? {x: value, y: index} : {x: index, y: value};
        });
        const series: ChartSeries = {type, name: 'Values', data};
        const values =
            type === 'bar-y'
                ? getAxisDomainValues([series], 'x', {registry: builtInSeriesRegistry})
                : getAxisDomainValues([series], 'y', {registry: builtInSeriesRegistry});
        expect(values).toHaveLength(data.length);
        expect(values).toEqual(expect.arrayContaining([-149_999, 0, 149_998]));
    },
);

it.each([
    {type: 'bar-x', axis: 'x', coordinate: 1},
    {type: 'area', axis: 'x', coordinate: 1},
    {type: 'waterfall', axis: 'x', coordinate: 1},
    {type: 'area-range', axis: 'x', coordinate: 1},
    {type: 'bar-y', axis: 'y', coordinate: 2},
    {type: 'x-range', axis: 'y', coordinate: 2},
] as const)(
    '$type delegates scalar $axis extraction to core for sparse point arrays',
    ({type, axis, coordinate}) => {
        const point = {x: 1, y: 2, x0: 0, x1: 3, y0: 4, y1: 5};
        const data = new Array<typeof point>(2);
        data[1] = point;
        const series: ChartSeries = {type, name: 'Scalar coordinates', data};
        expect(getAxisDomainValues([series], axis, {registry: builtInSeriesRegistry})).toEqual([
            undefined,
            coordinate,
        ]);
    },
);

it('preserves scalar extraction and stack accumulation for sparse point arrays', () => {
    const data = new Array<{x: number; y: number}>(2);
    data[1] = {x: 1, y: 2};
    const line: ChartSeries = {type: 'line', name: 'Line', data};
    const bars: ChartSeries = {type: 'bar-x', name: 'Bars', data};
    expect(getAxisDomainValues([line], 'x', {registry: builtInSeriesRegistry})).toEqual([
        undefined,
        1,
    ]);
    expect(getAxisDomainValues([line], 'y', {registry: builtInSeriesRegistry})).toEqual([
        undefined,
        2,
    ]);
    expect(getAxisDomainValues([bars], 'y', {registry: builtInSeriesRegistry})).toEqual([2]);
});
