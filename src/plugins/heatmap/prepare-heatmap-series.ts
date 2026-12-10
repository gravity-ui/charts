import type {ScaleOrdinal} from 'd3-scale';
import get from 'es-toolkit/compat/get';

import {DEFAULT_DATALABELS_STYLE} from '~core/constants';
import {DEFAULT_DATALABELS_PADDING} from '~core/series/constants';
import type {PreparedLegendOptions, PreparedSeries} from '~core/series/types';
import {prepareLegendSymbol} from '~core/series/utils';
import {getUniqId} from '~core/utils';
import {withSourcePoint} from '~core/utils/source-point';

import type {ChartSeriesOptions} from '../../types';

import type {PreparedHeatmapSeries} from './prepared-series';
import type {HeatmapSeries, HeatmapSeriesData} from './public-types';

type PrepareHeatmapSeriesArgs = {
    colorScale: ScaleOrdinal<string, string>;
    series: HeatmapSeries[];
    legend: PreparedLegendOptions;
    seriesOptions?: ChartSeriesOptions;
};

function prepareSeriesData(series: HeatmapSeries): HeatmapSeriesData[] {
    const nullMode = series.nullMode ?? 'skip';
    const data = series.data;
    switch (nullMode) {
        case 'zero':
            return data.map((p) => withSourcePoint(p, {...p, value: p.value ?? 0}));
        case 'skip':
        default:
            return data;
    }
}

export function prepareHeatmapSeries(args: PrepareHeatmapSeriesArgs): PreparedSeries[] {
    const {colorScale, series: seriesList, seriesOptions, legend} = args;

    return seriesList.map<PreparedHeatmapSeries>((series) => {
        const name = series.name || '';
        const color = series.color || colorScale(name);

        return {
            type: series.type,
            color,
            name,
            id: getUniqId(),
            visible: get(series, 'visible', true),
            legend: {
                enabled: get(series, 'legend.enabled', legend.enabled),
                symbol: prepareLegendSymbol(series),
                groupId: series.legend?.groupId ?? getUniqId(),
                source: series.legend,
                itemText: series.legend?.itemText ?? name,
            },
            data: prepareSeriesData(series),
            dataLabels: {
                enabled: series.dataLabels?.enabled || false,
                style: Object.assign({}, DEFAULT_DATALABELS_STYLE, series.dataLabels?.style),
                padding: get(series, 'dataLabels.padding', DEFAULT_DATALABELS_PADDING),
                html: series.dataLabels?.html ?? false,
                format: series.dataLabels?.format,
            },
            cursor: get(series, 'cursor', null),
            yAxis: get(series, 'yAxis', 0),
            tooltip: series.tooltip,
            borderColor:
                series.borderColor ??
                seriesOptions?.heatmap?.borderColor ??
                'var(--gcharts-shape-border-color)',
            borderWidth: series.borderWidth ?? seriesOptions?.heatmap?.borderWidth ?? 0,
            custom: series.custom,
        };
    }, []);
}
