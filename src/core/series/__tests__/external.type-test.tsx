import React from 'react';

import {Chart, ChartTooltipContent} from '@gravity-ui/charts';
import type {ChartDataWithPlugins} from '@gravity-ui/charts';
import {defineSeriesPlugin} from '@gravity-ui/charts/core';
import type {SeriesPlugin} from '@gravity-ui/charts/core';

import {emptyLayers, plugin, samplePlugin} from './fixtures/sample-plugin';
import type {SampleTypes} from './fixtures/sample-plugin';

export function checkChartProps(data: ChartDataWithPlugins<readonly [typeof plugin]>) {
    const chart = <Chart data={data} plugins={[plugin]} />;
    // @ts-expect-error A different descriptor cannot enable this series.
    const wrongPlugin = <Chart data={data} plugins={[samplePlugin()]} />;
    const events: NonNullable<typeof data.chart>['events'] = {
        click: ({targets}) => {
            const hit = targets?.[0];
            if (hit?.series.type === 'custom') {
                // @ts-expect-error Events expose only public series metadata.
                return hit.series.color;
            }
        },
    };
    return {chart, wrongPlugin, events};
}

export function checkTooltipConversion(series: SampleTypes<'custom'>['prepared']) {
    const chunk = {series, data: {x: 1, y: {label: '3'}}};
    interface LabelTypes extends SampleTypes<'custom'> {
        tooltipChunk: typeof chunk;
    }
    const descriptor = {
        type: 'custom',
        series: {prepare: () => [series]},
        layers: emptyLayers,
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

export function checkDescriptor() {
    const descriptor = {
        type: 'custom',
        series: {prepare: () => []},
        layers: emptyLayers,
    } as const;
    // @ts-expect-error A descriptor registers exactly one literal type.
    defineSeriesPlugin<SampleTypes<string>>(descriptor);
    // @ts-expect-error A union would also enable the unregistered type.
    defineSeriesPlugin<SampleTypes<'custom' | 'other'>>(descriptor);
    interface Types extends SampleTypes<'custom'> {
        options: {custom: {size: number}; line: {size: number}};
        tooltipChunk: {series: Types['prepared']; data: {value: number}; distance: number};
    }
    // @ts-expect-error Candidate distances are removed before callbacks.
    defineSeriesPlugin<Types>(descriptor);
    defineSeriesPlugin<Omit<Types, 'tooltipChunk'>>({
        ...descriptor,
        series: {
            prepare: ({seriesOptions}) => {
                // @ts-expect-error A plugin cannot declare options for another series.
                seriesOptions?.line?.size.toFixed();
                return [];
            },
        },
    });
}
