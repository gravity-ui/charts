import React from 'react';

import {Chart} from '@gravity-ui/charts';
import type {ChartDataWithPlugins} from '@gravity-ui/charts';
import {CHART_ERROR_CODE, defineSeriesPlugin} from '@gravity-ui/charts/core';
import type {BasePreparedSeries, SeriesPlugin} from '@gravity-ui/charts/core';

import type {ChartData} from '../../types';
import {validateData} from '../../validation';
import {getPreparedOptions} from '../prepare-options';
import {bindSeriesPlugins, findSeriesPlugin} from '../seriesRegistry';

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
const bind = bindSeriesPlugins([plugin]);

it('keeps bindings scoped to the owning chart and leaves input and built-ins unchanged', () => {
    const alternative = samplePlugin('custom');
    const other = bindSeriesPlugins([alternative]);
    const frozen = Object.freeze({...raw});
    const bound = bind(frozen);
    expect(findSeriesPlugin('custom', bound)).toBe(plugin);
    expect(findSeriesPlugin('custom', other(frozen))).toBe(alternative);
    expect(findSeriesPlugin('custom', frozen)).toBeUndefined();
    expect(findSeriesPlugin('custom')).toBeUndefined();
    expect(bound.data[0]).toBe(point);
    expect(getPreparedOptions(undefined, [bound])).toMatchObject({custom: {size: 5}});
    expect(getPreparedOptions()).not.toHaveProperty('custom');
});

it('rejects duplicate and built-in plugin types', () => {
    expect(() => bindSeriesPlugins([plugin, samplePlugin('custom')])).toThrow(/duplicate/);
    expect(() => bindSeriesPlugins([samplePlugin('line')])).toThrow(/duplicate/);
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
    const [boundCustom, boundSample, line] = data.series.data.map(bindSeriesPlugins(plugins));
    expect(findSeriesPlugin('custom', boundCustom)).toBe(plugins[0]);
    expect(findSeriesPlugin('sample', boundSample)).toBe(plugins[1]);
    expect(findSeriesPlugin('line', line)).toBe(findSeriesPlugin('line'));
});

export function checkChartProps(data: ChartDataWithPlugins<readonly [typeof plugin]>) {
    const chart = <Chart data={data} plugins={[plugin]} />;
    // @ts-expect-error The standard chart contract stays closed.
    const plain = <Chart data={data} />;
    // @ts-expect-error A different descriptor cannot enable this series.
    const wrongPlugin = <Chart data={data} plugins={[samplePlugin('sample')]} />;
    return {chart, plain, wrongPlugin};
}
