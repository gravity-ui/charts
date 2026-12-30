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
    interaction: {series: SampleTypes<T>['prepared']; point: {value: number}};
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

export const emptyLayers = {prepareData: () => ({renderData: []}), render: () => {}};

export function samplePlugin(series: Partial<SeriesPlugin<SampleTypes<'sample'>>['series']> = {}) {
    return defineSeriesPlugin<SampleTypes<'sample'>>({
        type: 'sample',
        series: {prepare: () => [], ...series},
        layers: emptyLayers,
    });
}

export const plugin = defineSeriesPlugin<SampleTypes<'custom'>>({
    type: 'custom',
    series: {prepare: () => [], optionsDefaults: {size: 5}},
    layers: emptyLayers,
});
