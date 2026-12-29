import React from 'react';

import {Chart, ChartTooltipContent} from '@gravity-ui/charts';
import type {ChartDataWithPlugins} from '@gravity-ui/charts';
import {defineSeriesPlugin} from '@gravity-ui/charts/core';
import type {SeriesPlugin} from '@gravity-ui/charts/core';

import {plugin, samplePlugin} from './fixtures/sample-plugin';
import type {SampleTypes} from './fixtures/sample-plugin';

export function checkChartProps(data: ChartDataWithPlugins<readonly [typeof plugin]>) {
    const chart = <Chart data={data} plugins={[plugin]} />;
    // @ts-expect-error A different descriptor cannot enable this series.
    const wrongPlugin = <Chart data={data} plugins={[samplePlugin('sample')]} />;
    return {chart, wrongPlugin};
}

export function checkTooltipConversion(series: SampleTypes<'custom'>['prepared']) {
    const chunk = {series, data: {x: 1, y: {label: '3'}}};
    interface LabelTypes extends SampleTypes<'custom'> {
        tooltipChunk: typeof chunk;
    }
    const descriptor = {
        type: 'custom',
        series: {prepare: () => [series]},
        layers: {prepareData: () => ({renderData: []}), render: () => {}},
        tooltip: {
            prepareData: () => ({
                chunks: [
                    {
                        ...chunk,
                        closest: true,
                        getChunkAtX: (matches) => (matches(chunk.data) ? chunk : undefined),
                    },
                ],
            }),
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
            getClosestItem: ({data}) => ({series, point: {value: Number(data.y.label)}}),
        },
    });
}
