import {defineSeriesPlugin, prepareLegendSymbol} from '@gravity-ui/charts/core';
import type {BasePreparedSeries, SeriesPlugin} from '@gravity-ui/charts/core';

interface SampleSeries<T extends string> {
    type: T;
    data: {value: number}[];
}

export interface SampleTypes<T extends string> {
    raw: SampleSeries<T>;
    prepared: BasePreparedSeries & SampleSeries<T>;
    shape: object;
    options: Record<T, {size?: number}>;
}

export function sampleSeriesDefaults(): BasePreparedSeries {
    return {
        id: 'one',
        name: 'Test',
        color: 'red',
        visible: true,
        custom: undefined,
        tooltip: undefined,
        cursor: null,
        legend: {enabled: false, groupId: 'one', itemText: 'Test', symbol: prepareLegendSymbol({})},
    };
}

export function samplePlugin<T extends string>(
    type: T,
    series: Partial<SeriesPlugin<SampleTypes<T>>['series']> = {},
) {
    return defineSeriesPlugin<SampleTypes<T>>({
        type,
        series: {prepare: () => [], ...series},
        layers: {prepareData: () => ({renderData: []}), render: () => {}},
    });
}

export const plugin = samplePlugin('custom', {optionsDefaults: {size: 5}});
