import {
    DEFAULT_BAR_BAND_PADDING,
    DEFAULT_BAR_MAX_WIDTH,
    DEFAULT_BAR_PADDING,
    DEFAULT_HOVER_STATE,
    DEFAULT_INACTIVE_STATE,
    getDefaultValueFormat,
    getDomainPoints,
    getSymbolBounds,
    getUniqId,
    prepareLegendSymbol,
    resolveValueFormatLang,
} from '@gravity-ui/charts/plugin';

import type {BoxplotSeriesOptions} from './public-types.js';
import type {BoxplotPlugin, PreparedSeries} from './types.js';
import {validate} from './validate.js';

const defaults = {
    groupPadding: DEFAULT_BAR_BAND_PADDING,
    barPadding: DEFAULT_BAR_PADDING,
    barMaxWidth: DEFAULT_BAR_MAX_WIDTH,
    borderWidth: 1,
    borderRadius: 0,
    median: {lineWidth: 2, lineColor: 'var(--g-color-text-primary)'},
    whiskers: {lineWidth: 1, capWidth: '50%'},
    outliers: {marker: {radius: 3, borderWidth: 0, symbol: 'circle'}},
    states: {hover: DEFAULT_HOVER_STATE, inactive: DEFAULT_INACTIVE_STATE},
} satisfies BoxplotSeriesOptions;

export function resolveOptions(options?: BoxplotSeriesOptions) {
    const marker = {...defaults.outliers.marker, ...options?.outliers?.marker};
    return {
        ...defaults,
        ...options,
        median: {...defaults.median, ...options?.median},
        whiskers: {...defaults.whiskers, ...options?.whiskers},
        marker: {...marker, symbolType: marker.symbol, strokeWidth: marker.borderWidth},
        hover: {...defaults.states.hover, ...options?.states?.hover},
        inactive: {...defaults.states.inactive, ...options?.states?.inactive},
    };
}

export const series: BoxplotPlugin['series'] = {
    allowEmptyData: true,
    optionsDefaults: defaults,
    validate,
    prepare: ({
        series: items,
        legend,
        colorScale,
        xAxis,
        yAxis,
        chartNumberFormat,
        seriesOptions,
    }) =>
        items.map<PreparedSeries>((item) => {
            const {name, data, custom, tooltip} = item;
            const axis = item.yAxis ?? 0;
            return {
                type: 'boxplot',
                id: getUniqId(),
                name,
                data,
                custom,
                tooltip,
                defaultTooltipValueFormat: resolveValueFormatLang(
                    getDefaultValueFormat({axis: yAxis?.[axis]}),
                    chartNumberFormat,
                ),
                color: item.color || colorScale(name),
                visible: item.visible ?? true,
                cursor: item.cursor ?? null,
                yAxis: axis,
                categories: xAxis?.categories ?? [],
                borderRadius:
                    item.borderRadius ??
                    seriesOptions?.boxplot?.borderRadius ??
                    defaults.borderRadius,
                dataLabels: item.dataLabels ?? {},
                legend: {
                    enabled: item.legend?.enabled ?? legend.enabled,
                    groupId: item.legend?.groupId ?? getUniqId(),
                    itemText: item.legend?.itemText ?? name,
                    source: item.legend,
                    symbol: prepareLegendSymbol({}),
                },
            };
        }),
};

export const axes: BoxplotPlugin['axes'] = {
    y: {
        getData: ({series: items, viewport}) => {
            const values = items.flatMap((item) =>
                getDomainPoints(item.data, viewport, {axes: 'x'}).flatMap((point) => [
                    point.low,
                    point.high,
                    ...(point.outliers ?? []),
                ]),
            );
            return {values, domainValues: values};
        },
    },
};

export const measureBounds: BoxplotPlugin['measureBounds'] = ({
    series: items,
    xScale,
    yScale,
    seriesOptions,
}) => {
    if (!('bandwidth' in xScale)) return [];
    const options = resolveOptions(seriesOptions?.boxplot);
    const marker = getSymbolBounds(options.marker);
    const extent =
        Math.max(options.whiskers.lineWidth, options.median.lineWidth, options.borderWidth) / 2;
    return items.flatMap((item) => {
        const scale = yScale[item.yAxis];
        if (!scale || 'bandwidth' in scale) return [];
        return item.data.flatMap((point) => {
            const start = xScale(typeof point.x === 'number' ? item.categories[point.x] : point.x);
            if (start === undefined) return [];
            const anchor = {
                x: start + xScale.bandwidth() / 2,
                yAxis: item.yAxis,
                left: 0,
                right: 0,
                top: extent,
                bottom: extent,
            };
            return [
                {...anchor, y: scale(point.low)},
                {...anchor, y: scale(point.high)},
                ...(point.outliers ?? []).map((value) => ({...anchor, ...marker, y: scale(value)})),
            ];
        });
    });
};
