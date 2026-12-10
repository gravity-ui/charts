import get from 'es-toolkit/compat/get';

import {
    DASH_STYLE,
    DEFAULT_DATALABELS_STYLE,
    LineCap,
    LineJoin,
    seriesRangeSliderOptionsDefaults,
} from '~core/constants';
import type {DashStyle} from '~core/constants';
import {
    DEFAULT_DATALABELS_PADDING,
    DEFAULT_HALO_OPTIONS,
    DEFAULT_LEGEND_SYMBOL_PADDING,
    DEFAULT_POINT_MARKER_OPTIONS,
} from '~core/series/constants';
import type {PrepareSeriesArgs} from '~core/series/plugin';
import type {PreparedLegendSymbol, PreparedSeriesMarker} from '~core/series/types';
import {prepareNormalMarker} from '~core/series/utils';
import {getDefaultValueFormat} from '~core/tooltip/utils';
import {getGradientMidColor, getUniqId, isLinearGradient} from '~core/utils';
import {merge} from '~core/utils/merge';
import {withSourcePoint} from '~core/utils/source-point';

import type {RectLegendSymbolOptions} from '../../types';

import type {PreparedLineSeries} from './prepared-series';
import type {LineSeries, LineSeriesData, LineSeriesDataLabels} from './public-types';
import type {LinePluginOptions} from './types';

export const DEFAULT_LEGEND_SYMBOL_SIZE = 16;
export const DEFAULT_LINE_WIDTH = 1;
export const DEFAULT_DASH_STYLE = DASH_STYLE.Solid;

export function resolveLabelPlacement(
    placement?: LineSeriesDataLabels['placement'],
): PreparedLineSeries['dataLabels']['placement'] {
    if (placement === 'auto') {
        return placement;
    }

    return placement?.length ? placement : ['top'];
}

export const DEFAULT_MARKER = {
    ...DEFAULT_POINT_MARKER_OPTIONS,
    enabled: false,
};

function prepareLinecap(
    dashStyle: DashStyle,
    series: LineSeries,
    seriesOptions?: LinePluginOptions,
) {
    const defaultLineCap = dashStyle === DASH_STYLE.Solid ? LineCap.Round : LineCap.None;
    const lineCapFromSeriesOptions = get(seriesOptions, 'line.linecap', defaultLineCap);

    return get(series, 'linecap', lineCapFromSeriesOptions);
}

function prepareLinejoin(
    dashStyle: DashStyle,
    series: LineSeries,
    seriesOptions?: LinePluginOptions,
) {
    const defaultLinejoin = dashStyle === DASH_STYLE.Solid ? LineJoin.Round : LineJoin.None;
    const linejoinFromSeriesOptions = seriesOptions?.line?.linejoin ?? defaultLinejoin;

    return (series?.linejoin ?? linejoinFromSeriesOptions) as LineJoin;
}

function prepareLineLegendSymbol(
    series: LineSeries,
    seriesOptions?: LinePluginOptions,
): PreparedLegendSymbol {
    const symbolOptions: RectLegendSymbolOptions = series.legend?.symbol || {};
    const defaultLineWidth = get(seriesOptions, 'line.lineWidth', DEFAULT_LINE_WIDTH);
    const width = symbolOptions?.width || DEFAULT_LEGEND_SYMBOL_SIZE;

    return {
        shape: 'path',
        width: width,
        bboxWidth: width,
        padding: symbolOptions?.padding || DEFAULT_LEGEND_SYMBOL_PADDING,
        strokeWidth: get(series, 'lineWidth', defaultLineWidth),
    };
}

function prepareMarker(
    series: LineSeries,
    seriesOptions?: LinePluginOptions,
): PreparedSeriesMarker {
    const seriesHoverState = get(seriesOptions, 'line.states.hover');
    const markerNormalState = prepareNormalMarker(
        DEFAULT_MARKER,
        seriesOptions?.line?.marker,
        series.marker,
    );
    const hoveredMarkerDefaultOptions = {
        enabled: true,
        enabledForNormal: seriesHoverState?.enabled !== false,
        radius: markerNormalState.radius,
        borderWidth: 1,
        borderColor: '#ffffff',
        halo: {...DEFAULT_HALO_OPTIONS, enabled: false},
    };
    const hoverMarker = merge(hoveredMarkerDefaultOptions, seriesHoverState?.marker);

    return {
        states: {
            normal: markerNormalState,
            hover: hoverMarker,
        },
    };
}

function prepareSeriesData(series: LineSeries): LineSeriesData[] {
    const nullMode = series.nullMode ?? 'skip';
    const data = series.data;
    switch (nullMode) {
        case 'zero':
            return data.map((p) => withSourcePoint(p, {...p, y: p.y ?? 0}));
        case 'connect':
            return data.filter((p) => p.y !== null && p.y !== undefined);
        case 'skip':
        default:
            return data;
    }
}

export function prepareLineSeries(args: PrepareSeriesArgs<LineSeries, LinePluginOptions>) {
    const {colorScale, series: seriesList, seriesOptions, legend, yAxis} = args;

    const defaultLineWidth = get(seriesOptions, 'line.lineWidth', DEFAULT_LINE_WIDTH);
    const defaultDashStyle = get(seriesOptions, 'line.dashStyle', DEFAULT_DASH_STYLE);

    return seriesList.map<PreparedLineSeries>((series) => {
        const id = getUniqId();
        const name = series.name || '';
        const seriesColor = series.color || colorScale(name);
        const gradient = isLinearGradient(seriesColor) ? seriesColor : undefined;
        const color =
            typeof seriesColor === 'string' ? seriesColor : getGradientMidColor(seriesColor);
        const dashStyle = get(series, 'dashStyle', defaultDashStyle);
        const yAxisIndex = get(series, 'yAxis', 0);

        const prepared: PreparedLineSeries = {
            type: series.type,
            color,
            lineWidth: get(series, 'lineWidth', defaultLineWidth),
            name,
            id,
            visible: get(series, 'visible', true),
            legend: {
                enabled: get(series, 'legend.enabled', legend.enabled),
                symbol: prepareLineLegendSymbol(series, seriesOptions),
                groupId: series.legend?.groupId ?? getUniqId(),
                source: series.legend,
                itemText: series.legend?.itemText ?? name,
            },
            data: prepareSeriesData(series),
            dataLabels: {
                enabled: series.dataLabels?.enabled || false,
                style: Object.assign({}, DEFAULT_DATALABELS_STYLE, series.dataLabels?.style),
                padding: get(series, 'dataLabels.padding', DEFAULT_DATALABELS_PADDING),
                allowOverlap: get(series, 'dataLabels.allowOverlap', false),
                html: get(series, 'dataLabels.html', false),
                format: series.dataLabels?.format,
                anchor: series.dataLabels?.anchor ?? 'center',
                placement: resolveLabelPlacement(series.dataLabels?.placement),
                placementFallback: series.dataLabels?.placementFallback ?? 'show',
            },
            marker: prepareMarker(series, seriesOptions),
            dashStyle: dashStyle,
            linecap: prepareLinecap(dashStyle, series, seriesOptions) as LineCap,
            linejoin: prepareLinejoin(dashStyle, series, seriesOptions),
            interpolation: series.interpolation,
            opacity: get(series, 'opacity', null),
            cursor: get(series, 'cursor', null),
            yAxis: yAxisIndex,
            gradient,
            tooltip: {
                ...series.tooltip,
                valueFormat:
                    series.tooltip?.valueFormat ??
                    getDefaultValueFormat({axis: yAxis?.[yAxisIndex]}),
            },
            rangeSlider: {
                ...seriesRangeSliderOptionsDefaults,
                ...series.rangeSlider,
            },
            custom: series.custom,
        };

        return prepared;
    }, []);
}
