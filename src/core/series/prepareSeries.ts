import {scaleOrdinal} from 'd3-scale';

import type {
    ChartData,
    ChartNumberFormat,
    ChartXAxis,
    ChartYAxis,
    MeaningfulAny,
    ValueFormat,
} from '../../types';
import {getSeriesNames, resolveValueFormatLang} from '../utils';

import {getSeriesLayers} from './layers';
import {deriveSeries, getBoundPlugin, getSeriesPlugin} from './seriesRegistry';
import type {PreparedLegendOptions, PreparedSeries} from './types';

interface SeriesNumberFormats {
    dataLabels?: {format?: ValueFormat<MeaningfulAny>};
    tooltip?: {valueFormat?: ValueFormat<MeaningfulAny>};
}

/**
 * Returns the series with the chart's language filled into its `dataLabels.format` and
 * `tooltip.valueFormat` when they are number formats without `lang`.
 */
export function resolveSeriesNumberFormats<T extends SeriesNumberFormats>(
    series: T,
    chartNumberFormat: ChartNumberFormat | undefined,
): T {
    const {dataLabels, tooltip} = series;
    const format = resolveValueFormatLang(dataLabels?.format, chartNumberFormat);
    const valueFormat = resolveValueFormatLang(tooltip?.valueFormat, chartNumberFormat);

    if (format === dataLabels?.format && valueFormat === tooltip?.valueFormat) {
        return series;
    }

    return deriveSeries(series, {
        ...series,
        ...(format === dataLabels?.format ? undefined : {dataLabels: {...dataLabels, format}}),
        ...(valueFormat === tooltip?.valueFormat
            ? undefined
            : {tooltip: {...tooltip, valueFormat}}),
    });
}

export const getPreparedSeries = async ({
    seriesData,
    seriesOptions,
    colors,
    preparedLegend,
    xAxis,
    yAxis,
    chartNumberFormat,
}: {
    seriesData: ChartData['series']['data'];
    seriesOptions: ChartData['series']['options'];
    colors: string[];
    preparedLegend?: PreparedLegendOptions | null;
    xAxis?: ChartXAxis | null;
    yAxis?: ChartYAxis[];
    chartNumberFormat?: ChartNumberFormat;
}) => {
    const seriesNames = getSeriesNames(seriesData);
    const colorScale = scaleOrdinal(seriesNames, colors);
    const acc: PreparedSeries[] = [];

    if (!preparedLegend) {
        return acc;
    }

    const layers = getSeriesLayers(seriesData, (item, index) => `${item.type}_${index}`);
    for (const layer of layers) {
        const plugin = getSeriesPlugin(layer.series[0]);
        const prepared = await plugin.series.prepare({
            series: layer.series.map((series) =>
                resolveSeriesNumberFormats(series, chartNumberFormat),
            ),
            seriesOptions,
            legend: preparedLegend,
            colorScale,
            colors,
            xAxis,
            yAxis,
            chartNumberFormat,
        });
        const source = layer.series[0];
        if (getBoundPlugin(source)) {
            acc.push(...prepared.map((item) => deriveSeries(source, {...item})));
        } else {
            acc.push(...prepared);
        }
    }

    return acc;
};
