import {scaleOrdinal} from 'd3-scale';

import type {ChartData, ChartNumberFormat, ChartXAxis, ChartYAxis} from '../../types';
import {getSeriesNames} from '../utils';

import {getSeriesLayers} from './layers';
import {getSeriesPlugin} from './seriesRegistry';
import type {PreparedLegendOptions, PreparedSeries} from './types';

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
        const plugin = getSeriesPlugin(layer.series[0].type);
        acc.push(
            ...(await plugin.series.prepare({
                series: layer.series,
                seriesOptions,
                legend: preparedLegend,
                colorScale,
                colors,
                xAxis,
                yAxis,
                chartNumberFormat,
            })),
        );
    }

    return acc;
};
