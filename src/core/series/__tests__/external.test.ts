import {getDefaultTooltipHeaderFormat} from '@gravity-ui/charts';
import type {ChartDataWithPlugins} from '@gravity-ui/charts';
import {CHART_ERROR_CODE, defineSeriesPlugin} from '@gravity-ui/charts/core';
import {builtInSeriesRegistry, createSeriesRegistry} from '~core/series/seriesRegistry';

import type {ChartData} from '../../types';
import {getChartClosest} from '../../utils/get-closest-data';
import {validateData} from '../../validation';
import {getPreparedOptions} from '../prepare-options';
import {prepareLegendSymbol} from '../utils';

import {plugin, samplePlugin} from './fixtures/sample-plugin';
import type {SampleTypes} from './fixtures/sample-plugin';

const point = {value: 3};
const raw = {type: 'custom' as const, data: [point]};
const registry = createSeriesRegistry([plugin]);

it('keeps defaults and validation scoped to the owning chart', () => {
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
});
