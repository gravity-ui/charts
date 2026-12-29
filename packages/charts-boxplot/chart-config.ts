import type {
    ChartData,
    ChartInteractionItem,
    ChartOptions,
    ChartSeries,
    ChartSeriesOptions,
    ChartTooltip,
} from '@gravity-ui/charts';

import type {BoxplotSeries, BoxplotSeriesOptions, BoxplotTooltipChunk} from './src/public-types';

export type JsonValue = null | boolean | number | string | JsonValue[] | {[key: string]: JsonValue};

interface Options extends ChartSeriesOptions<JsonValue> {
    boxplot?: BoxplotSeriesOptions;
}

/** Serializable configuration for charts with the boxplot plugin. */
export interface ChartConfig extends Omit<ChartData<JsonValue>, 'series' | 'chart' | 'tooltip'> {
    chart?: ChartOptions<ChartInteractionItem, BoxplotTooltipChunk>;
    tooltip?: ChartTooltip<JsonValue, BoxplotTooltipChunk>;
    series: {data: (ChartSeries<JsonValue> | BoxplotSeries<JsonValue>)[]; options?: Options};
}
