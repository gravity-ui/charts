import get from 'es-toolkit/compat/get';

import {DEFAULT_DATALABELS_STYLE, seriesRangeSliderOptionsDefaults} from '~core/constants';
import {
    DEFAULT_DATALABELS_PADDING,
    DEFAULT_HALO_OPTIONS,
    DEFAULT_POINT_MARKER_OPTIONS,
} from '~core/series/constants';
import type {PrepareSeriesArgs} from '~core/series/plugin';
import {prepareLegendSymbol} from '~core/series/utils';
import {getDefaultValueFormat} from '~core/tooltip/utils';
import type {PointMarkerOptions} from '~core/types/chart/marker';
import {getSymbolType, getUniqId, resolveValueFormatLang} from '~core/utils';
import {merge} from '~core/utils/merge';
import {withSourcePoint} from '~core/utils/source-point';

import type {PreparedScatterSeries} from './prepared-series';
import type {ScatterSeries, ScatterSeriesData} from './public-types';
import type {ScatterPluginOptions} from './types';

const DEFAULT_CLUSTER_MINIMUM_SIZE = 2;
const DEFAULT_CLUSTER_RADIUS = 8;
const DEFAULT_CLUSTER_GRID_SIZE = 50;
const DEFAULT_CLUSTER_DATALABELS_STYLE = {
    ...DEFAULT_DATALABELS_STYLE,
    fontSize: '10px',
    fontColor: 'var(--g-color-text-light-primary)',
};

function prepareMarker(
    series: ScatterSeries,
    seriesOptions: ScatterPluginOptions | undefined,
    index: number,
) {
    const seriesHoverState = get(seriesOptions, 'scatter.states.hover');
    const markerNormalState: Required<Omit<PointMarkerOptions, 'color'>> = {
        ...DEFAULT_POINT_MARKER_OPTIONS,
        enabled: true,
        symbol: (series as ScatterSeries).symbolType || getSymbolType(index),
    };

    const hoveredMarkerDefaultOptions = {
        enabled: true,
        radius: markerNormalState.radius,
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

function prepareSeriesData(series: ScatterSeries): ScatterSeriesData[] {
    const nullMode = series.nullMode ?? 'skip';
    const data = series.data;

    switch (nullMode) {
        case 'zero':
            return data.map((p) => withSourcePoint(p, {...p, x: p.x ?? 0, y: p.y ?? 0}));
        case 'skip':
        default:
            return data.filter((p) => p.y !== null && p.x !== null);
    }
}

export function prepareScatterSeries(
    args: PrepareSeriesArgs<ScatterSeries, ScatterPluginOptions>,
): PreparedScatterSeries[] {
    const {colorScale, series, seriesOptions, legend, yAxis, chartNumberFormat} = args;

    return series.map<PreparedScatterSeries>((s, index) => {
        const id = getUniqId();
        const name = 'name' in s && s.name ? s.name : '';
        const symbolType = (s as ScatterSeries).symbolType || getSymbolType(index);
        const yAxisIndex = get(s, 'yAxis', 0);
        const marker = prepareMarker(s, seriesOptions, index);

        const prepared: PreparedScatterSeries = {
            id,
            type: s.type,
            name,
            color: get(s, 'color', colorScale(name)),
            visible: get(s, 'visible', true),
            legend: {
                enabled: s.legend?.enabled ?? legend.enabled,
                symbol: prepareLegendSymbol(s, symbolType),
                groupId: s.legend?.groupId ?? getUniqId(),
                source: s.legend,
                itemText: s.legend?.itemText ?? name,
            },
            data: prepareSeriesData(s),
            cluster: {
                enabled: s.cluster?.enabled ?? false,
                layoutAlgorithm: {
                    type: s.cluster?.layoutAlgorithm?.type ?? 'grid',
                    gridSize: s.cluster?.layoutAlgorithm?.gridSize ?? DEFAULT_CLUSTER_GRID_SIZE,
                },
                overlapMode: s.cluster?.overlapMode ?? 'allow',
                minimumClusterSize: s.cluster?.minimumClusterSize ?? DEFAULT_CLUSTER_MINIMUM_SIZE,
                marker: {
                    ...marker.states.normal,
                    radius: DEFAULT_CLUSTER_RADIUS,
                    ...s.cluster?.marker,
                },
                dataLabels: {
                    enabled: s.cluster?.dataLabels?.enabled ?? true,
                    allowOverlap: s.cluster?.dataLabels?.allowOverlap ?? true,
                    format: resolveValueFormatLang(
                        s.cluster?.dataLabels?.format,
                        chartNumberFormat,
                    ),
                    style: Object.assign(
                        {},
                        DEFAULT_CLUSTER_DATALABELS_STYLE,
                        s.cluster?.dataLabels?.style,
                    ),
                },
            },
            dataLabels: {
                enabled: s.dataLabels?.enabled || false,
                style: Object.assign({}, DEFAULT_DATALABELS_STYLE, s.dataLabels?.style),
                padding: get(s, 'dataLabels.padding', DEFAULT_DATALABELS_PADDING),
                allowOverlap: get(s, 'dataLabels.allowOverlap', false),
                html: get(s, 'dataLabels.html', false),
                format: s.dataLabels?.format,
            },
            marker,
            cursor: get(s, 'cursor', null),
            yAxis: yAxisIndex,
            tooltip: {
                ...s.tooltip,
                valueFormat:
                    s.tooltip?.valueFormat ?? getDefaultValueFormat({axis: yAxis?.[yAxisIndex]}),
            },
            rangeSlider: Object.assign({}, seriesRangeSliderOptionsDefaults, s.rangeSlider),
            custom: s.custom,
        };

        return prepared;
    }, []);
}
