import React from 'react';

import {Chart, ChartTooltipContent, getDefaultTooltipHeaderFormat} from '@gravity-ui/charts';
import type {ChartDataWithPlugins} from '@gravity-ui/charts';
import {CHART_ERROR_CODE, defineSeriesPlugin} from '@gravity-ui/charts/core';
import type {BasePreparedSeries, SeriesPlugin} from '@gravity-ui/charts/core';
import {
    builtInSeriesRegistry,
    createSeriesRegistry,
    findSeriesPlugin,
    getSeriesPlugin,
} from '~core/series/seriesRegistry';

import type {ChartData} from '../../types';
import {getChartClosest} from '../../utils/get-closest-data';
import {validateData} from '../../validation';
import {getPreparedOptions} from '../prepare-options';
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
    series: Partial<SeriesPlugin<SampleTypes<T>>['series']> = {},
) {
    return defineSeriesPlugin<SampleTypes<T>>({
        type,
        series: {prepare: () => [], ...series},
        layers: {prepareData: () => ({renderData: []}), render: () => {}},
    });
}

const plugin = samplePlugin('custom', {optionsDefaults: {size: 5}});
const point = {value: 3};
const raw = {type: 'custom' as const, data: [point]};
const registry = createSeriesRegistry([plugin]);

it('keeps defaults and validation scoped to the owning chart', () => {
    expect(findSeriesPlugin('custom', builtInSeriesRegistry)).toBeUndefined();
    expect(getPreparedOptions(undefined, registry)).toMatchObject({custom: {size: 5}});
    expect(getPreparedOptions(undefined, builtInSeriesRegistry)).not.toHaveProperty('custom');
    const data = {series: {data: [raw]}} as unknown as ChartData;
    expect(() => validateData(data, registry)).not.toThrow();
    expect(() => validateData(data, builtInSeriesRegistry)).toThrow(
        expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
    );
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
    function tooltipPlugin(value: number) {
        return defineSeriesPlugin<SampleTypes<'custom'>>({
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
    }

    const descriptor = tooltipPlugin(2);
    const first = createSeriesRegistry([descriptor]);
    const second = createSeriesRegistry([tooltipPlugin(5)]);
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
    }
    expect(
        getDefaultTooltipHeaderFormat({
            seriesData: [raw],
            plugins: [descriptor],
            xAxis: {type: 'linear'},
        }),
    ).toEqual({type: 'number'});
});

it.each(['custom series', ' custom', 'custom\tseries'])('rejects whitespace in %j', (type) => {
    expect(() => createSeriesRegistry([samplePlugin(type)])).toThrow(
        expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
    );
});

it('rejects duplicate and built-in plugin types', () => {
    expect(() => createSeriesRegistry([plugin, samplePlugin('custom')])).toThrow(/duplicate/);
    expect(() => createSeriesRegistry([samplePlugin('line')])).toThrow(/duplicate/);
});

it('validates multiple external series alongside a built-in series', () => {
    const validate = jest.fn();
    const plugins = [plugin, samplePlugin('sample', {validate})] as const;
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
    validateData(data as ChartData, local);
    expect(validate).toHaveBeenCalledWith(
        expect.objectContaining({
            series: data.series.data[1],
            allSeries: data.series.data,
            seriesOptions: data.series.options,
        }),
    );
    expect(getSeriesPlugin('custom', local)).toBe(plugins[0]);
    expect(getSeriesPlugin('sample', local)).toBe(plugins[1]);
    expect(getSeriesPlugin('line', local)).toBe(findSeriesPlugin('line', builtInSeriesRegistry));
});

export function checkChartProps(data: ChartDataWithPlugins<readonly [typeof plugin]>) {
    const chart = <Chart data={data} plugins={[plugin]} />;
    // @ts-expect-error A different descriptor cannot enable this series.
    const wrongPlugin = <Chart data={data} plugins={[samplePlugin('sample')]} />;
    return {chart, wrongPlugin};
}

export function checkTooltipConversion(series: SampleTypes<'custom'>['prepared']) {
    interface LabelTypes extends SampleTypes<'custom'> {
        tooltipChunk: {series: typeof series; data: {label: string}};
    }
    const descriptor = {
        type: 'custom',
        series: {prepare: () => [series]},
        layers: {prepareData: () => ({renderData: []}), render: () => {}},
        tooltip: {
            prepareData: () => ({chunks: [{series, data: {label: '3'}, closest: true}]}),
            rows: [],
        },
    } satisfies SeriesPlugin<LabelTypes>;
    const {type, layers, series: lifecycle} = descriptor;
    // @ts-expect-error The type map must be supplied to keep the literal series type.
    defineSeriesPlugin({type, layers, series: lifecycle});
    const hovered = [{series, data: {value: 1}, closest: true}];
    // @ts-expect-error Standalone plugin chunks require an explicit plugin list.
    <ChartTooltipContent hovered={hovered} />;
    <ChartTooltipContent hovered={hovered} plugins={[plugin]} />;
    // @ts-expect-error A label cannot be returned as the raw point in tooltip mode.
    defineSeriesPlugin<LabelTypes>(descriptor);
    return defineSeriesPlugin<LabelTypes>({
        ...descriptor,
        interaction: {
            getTargetElements: () => [],
            prepareNearestData: () => [],
            getClosestItem: ({data}) => ({series, point: {value: Number(data.label)}}),
        },
    });
}
