import React from 'react';

import {Chart} from '@gravity-ui/charts';
import type {ChartDataWithPlugins} from '@gravity-ui/charts';
import {CHART_ERROR_CODE, defineSeriesPlugin} from '@gravity-ui/charts/core';
import type {BasePreparedSeries, SeriesPlugin} from '@gravity-ui/charts/core';

import {prepareTooltipHeaderFormat} from '../../tooltip/header';
import type {ChartData} from '../../types';
import {getChartClosest} from '../../utils/get-closest-data';
import {validateData} from '../../validation';
import {getPreparedOptions} from '../prepare-options';
import {
    bindSeries,
    createSeriesRegistry,
    findSeriesPlugin,
    getBoundPlugin,
    getSeriesPlugin,
} from '../seriesRegistry';
import {prepareLegendSymbol} from '../utils';

interface SampleSeries<T extends string> {
    type: T;
    data: {value: number}[];
}

interface SampleTypes<T extends string> {
    raw: SampleSeries<T>;
    prepared: BasePreparedSeries & SampleSeries<T>;
    shape: object;
    options: Record<T, {size?: number}>;
}

function samplePlugin<T extends string>(
    type: T,
    optionsDefaults?: SeriesPlugin<SampleTypes<T>>['series']['optionsDefaults'],
) {
    return defineSeriesPlugin<SampleTypes<T>>({
        type,
        series: {optionsDefaults, prepare: () => []},
        layers: {prepareData: () => ({renderData: []}), render: () => {}},
    });
}

const plugin = samplePlugin('custom', {size: 5});
const point = {value: 3};
const raw = {type: 'custom' as const, data: [point]};
const registry = createSeriesRegistry([plugin]);

it('validates common options once and exposes peer series to the external lifecycle', () => {
    const validateOptions = jest.fn();
    const validate = jest.fn();
    const descriptor = defineSeriesPlugin<SampleTypes<'custom'>>({
        type: 'custom',
        series: {
            validateOptions,
            validate: ({series, allSeries}) =>
                validate(allSeries.filter((item) => item.type === series.type)),
            prepare: () => [],
        },
        layers: {prepareData: () => ({renderData: []}), render: () => {}},
    });
    const data = {series: {data: [raw, {...raw}], options: {custom: {size: 8}}}};
    validateData(data as unknown as ChartData, createSeriesRegistry([descriptor]));
    expect(validateOptions).toHaveBeenCalledTimes(1);
    expect(validateOptions).toHaveBeenCalledWith(data.series.options);
    expect(validate).toHaveBeenCalledTimes(2);
    expect(validate).toHaveBeenCalledWith(data.series.data);
});

it('keeps bindings scoped to the owning chart and leaves input and built-ins unchanged', () => {
    const alternative = samplePlugin('custom');
    const other = createSeriesRegistry([alternative]);
    const frozen = Object.freeze({...raw});
    const bound = bindSeries(frozen, registry);
    expect(getSeriesPlugin(bound)).toBe(plugin);
    expect(getSeriesPlugin(bindSeries(frozen, other))).toBe(alternative);
    expect(getBoundPlugin(frozen)).toBeUndefined();
    expect(findSeriesPlugin('custom')).toBeUndefined();
    expect(bound.data[0]).toBe(point);
    expect(getPreparedOptions(undefined, [bound])).toMatchObject({custom: {size: 5}});
    expect(getPreparedOptions()).not.toHaveProperty('custom');
});

it('requires a local descriptor even when reusing another chart’s series', () => {
    const bound = bindSeries(raw, registry);
    expect(getBoundPlugin({...bound})).toBeUndefined();
    for (const series of [bound, {...bound}]) {
        const data = {series: {data: [series]}} as unknown as ChartData;
        expect(() => validateData(data)).toThrow(
            expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
        );
        expect(() => validateData(data, registry)).not.toThrow();
    }
});

it('resolves copied tooltip series against the registry of each chart', () => {
    const prepared: SampleTypes<'custom'>['prepared'] = {
        ...raw,
        id: 'one',
        name: 'Test',
        color: 'red',
        visible: true,
        custom: undefined,
        tooltip: undefined,
        cursor: null,
        legend: {enabled: false, groupId: 'one', itemText: 'Test', symbol: prepareLegendSymbol({})},
    };
    function chart(value: number) {
        const descriptor = defineSeriesPlugin<SampleTypes<'custom'>>({
            type: 'custom',
            series: {prepare: () => [prepared]},
            layers: {prepareData: () => ({renderData: []}), render: () => {}},
            tooltip: {
                prepareData: () => ({
                    chunks: [{series: {...prepared}, data: {value}, closest: true}],
                }),
                header: {axis: 'x', getValue: () => value},
                rows: [],
            },
            interaction: {
                prepareNearestData: () => [],
                getTargetElements: () => [],
                getClosestItem: ({data, series}) => ({point: {value: data.value * 2}, series}),
            },
        });
        return createSeriesRegistry([descriptor]);
    }
    const first = chart(2);
    const second = chart(5);
    for (const [owner, expected] of [
        [first, 4],
        [second, 10],
        [first, 4],
    ] as const) {
        const hit = getChartClosest({
            registry: owner,
            position: [10, 10],
            mode: 'tooltip',
            boundsWidth: 100,
            boundsHeight: 100,
            seriesOrder: ['one'],
            shapesBySeriesType: new Map([['custom', [{}]]]),
        });
        expect(hit?.point).toEqual({value: expected});
        const header = prepareTooltipHeaderFormat({
            registry: owner,
            seriesData: [raw] as unknown as ChartData['series']['data'],
            xAxis: {type: 'linear'},
        });
        expect(header()).toEqual({type: 'number'});
    }
});

it('rejects duplicate and built-in plugin types', () => {
    expect(() => createSeriesRegistry([plugin, samplePlugin('custom')])).toThrow(/duplicate/);
    expect(() => createSeriesRegistry([samplePlugin('line')])).toThrow(/duplicate/);
});

it('requires the plugin on the chart that uses its series', () => {
    expect(() => validateData({series: {data: [raw]}} as unknown as ChartData)).toThrow(
        expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
    );
});

it('binds multiple external series alongside a built-in series', () => {
    const plugins = [plugin, samplePlugin('sample')] as const;
    const data: ChartDataWithPlugins<typeof plugins> = {
        series: {
            data: [
                raw,
                {type: 'sample', data: [{value: 1}]},
                {type: 'line', name: 'Target', data: [{x: 0, y: 1}]},
            ],
            options: {sample: {size: 4}, custom: {size: 3}},
        },
    };
    const local = createSeriesRegistry(plugins);
    const [boundCustom, boundSample, line] = data.series.data.map((item) =>
        bindSeries(item, local),
    );
    expect(getSeriesPlugin(boundCustom)).toBe(plugins[0]);
    expect(getSeriesPlugin(boundSample)).toBe(plugins[1]);
    expect(getSeriesPlugin(line)).toBe(findSeriesPlugin('line'));
});

export function checkChartProps(data: ChartDataWithPlugins<readonly [typeof plugin]>) {
    const chart = <Chart data={data} plugins={[plugin]} />;
    // @ts-expect-error The standard chart contract stays closed.
    const plain = <Chart data={data} />;
    // @ts-expect-error A different descriptor cannot enable this series.
    const wrongPlugin = <Chart data={data} plugins={[samplePlugin('sample')]} />;
    return {chart, plain, wrongPlugin};
}
