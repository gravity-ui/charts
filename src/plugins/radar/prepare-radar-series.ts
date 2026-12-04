import {scaleOrdinal} from 'd3-scale';
import get from 'es-toolkit/compat/get';

import {DEFAULT_DATALABELS_STYLE} from '~core/constants';
import {
    DEFAULT_DATALABELS_PADDING,
    DEFAULT_HALO_OPTIONS,
    DEFAULT_POINT_MARKER_OPTIONS,
} from '~core/series/constants';
import type {PreparedLegendOptions, PreparedSeriesMarker} from '~core/series/types';
import {prepareLegendSymbol} from '~core/series/utils';
import {getUniqId} from '~core/utils';
import {merge} from '~core/utils/merge';

import type {ChartSeriesOptions, RadarSeries} from '../../types';

import type {PreparedRadarSeries} from './prepared-series';

type PrepareRadarSeriesArgs = {
    series: RadarSeries[];
    seriesOptions?: ChartSeriesOptions;
    legend: PreparedLegendOptions;
    colors: string[];
};

export const DEFAULT_MARKER = {
    ...DEFAULT_POINT_MARKER_OPTIONS,
    enabled: true,
    radius: 2,
};

function prepareMarker(
    series: RadarSeries,
    seriesOptions?: ChartSeriesOptions,
): PreparedSeriesMarker {
    const seriesHoverState = get(seriesOptions, 'radar.states.hover');
    const markerDefaults = seriesOptions?.radar?.marker;
    const markerNormalState = {
        ...DEFAULT_MARKER,
        ...markerDefaults,
        ...series.marker,
        color: series.marker?.color ?? markerDefaults?.color,
    };
    const hoveredMarkerDefaultOptions = {
        enabled: true,
        radius: markerNormalState.radius + 1,
        borderWidth: 1,
        borderColor: '#ffffff',
        halo: DEFAULT_HALO_OPTIONS,
    };

    return {
        states: {
            normal: markerNormalState,
            hover: merge(hoveredMarkerDefaultOptions, seriesHoverState?.marker),
        },
    };
}

export function prepareRadarSeries(args: PrepareRadarSeriesArgs) {
    const {series: radarSeries, seriesOptions, legend, colors} = args;
    const colorScale = scaleOrdinal(
        radarSeries.map((s, index) => s.name ?? `Series ${index + 1}`),
        colors,
    );
    const categories = radarSeries.find((s) => s.categories?.length)?.categories ?? [];

    return radarSeries.map((series, index) => {
        const name = series.name ?? `Series ${index + 1}`;
        const color = series.color ?? colorScale(name);
        const preparedSeries: PreparedRadarSeries = {
            type: 'radar',
            data: series.data,
            categories,
            id: getUniqId(),
            name,
            color,
            visible: typeof series.visible === 'boolean' ? series.visible : true,
            legend: {
                enabled: get(series, 'legend.enabled', legend.enabled),
                symbol: prepareLegendSymbol(series),
                groupId: series.legend?.groupId ?? getUniqId(),
                source: series.legend,
                itemText: series.legend?.itemText ?? name,
            },
            borderColor: series.borderColor || color,
            borderWidth: series.borderWidth ?? 1,
            fillOpacity: series.fillOpacity ?? 0.25,
            dataLabels: {
                enabled: get(series, 'dataLabels.enabled', true),
                style: Object.assign({}, DEFAULT_DATALABELS_STYLE, series.dataLabels?.style),
                padding: get(series, 'dataLabels.padding', DEFAULT_DATALABELS_PADDING),
                allowOverlap: get(series, 'dataLabels.allowOverlap', false),
                html: get(series, 'dataLabels.html', false),
                format: series.dataLabels?.format,
            },
            cursor: get(series, 'cursor', null),
            marker: prepareMarker(series, seriesOptions),
            tooltip: series.tooltip,
            custom: series.custom,
        };

        return preparedSeries;
    });
}
