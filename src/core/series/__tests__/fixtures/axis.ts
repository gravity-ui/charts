import type {PreparedYAxis} from '~core/axes/types';
import {getPreparedSeries} from '~core/series/prepareSeries';
import {builtInSeriesRegistry} from '~core/series/seriesRegistry';
import type {PreparedLegendOptions} from '~core/series/types';
import type {ChartSeries, ChartSeriesOptions} from '~core/types';

export const axis = {
    type: 'linear',
    padding: {min: 0, max: 0},
    startOnTick: false,
    endOnTick: false,
    plotIndex: 0,
    ticks: {},
    labels: {enabled: false, lineHeight: 12, padding: 4},
} as PreparedYAxis;

export function prepare(seriesData: ChartSeries[], seriesOptions?: ChartSeriesOptions) {
    return getPreparedSeries({
        registry: builtInSeriesRegistry,
        seriesData,
        colors: ['black'],
        preparedLegend: {enabled: true} as PreparedLegendOptions,
        seriesOptions,
    });
}
