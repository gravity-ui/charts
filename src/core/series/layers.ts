import {group} from 'd3-array';

import type {ChartSeries} from '../../types';

import {getSeriesPlugin} from './seriesRegistry';
import type {SeriesRegistry} from './seriesRegistry';
import type {PreparedSeries} from './types';

interface SeriesLayer<TSeries> {
    key: string;
    series: TSeries[];
}

export function getSeriesLayers<TSeries extends ChartSeries | PreparedSeries>(
    series: readonly TSeries[],
    getSeriesKey: (series: TSeries, index: number) => string,
    registry: SeriesRegistry,
): SeriesLayer<TSeries>[] {
    const layers = group(series, (item, index) => {
        const key = getSeriesPlugin(item.type, registry).layers.getKey?.({
            series: item,
            seriesKey: getSeriesKey(item, index),
        });
        return JSON.stringify([item.type, key]);
    });
    return Array.from(layers, ([key, items]) => ({key, series: items}));
}
