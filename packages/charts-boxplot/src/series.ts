import {
    getDefaultValueFormat,
    getDomainPoints,
    getSymbolBounds,
    getUniqId,
    prepareLegendSymbol,
    resolveValueFormatLang,
} from '@gravity-ui/charts/core';

import {boxplotDefaults, getMarkerGeometry, getStrokeWidths} from './defaults.js';
import type {BoxplotPlugin, PreparedSeries} from './types.js';
import {validate} from './validate.js';

export const series: BoxplotPlugin['series'] = {
    optionsDefaults: boxplotDefaults,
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
                    boxplotDefaults.borderRadius,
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
    if (!('bandwidth' in xScale)) {
        return [];
    }
    const options = seriesOptions?.boxplot;
    const marker = getSymbolBounds(getMarkerGeometry(options));
    const {whiskerWidth, medianWidth, borderWidth} = getStrokeWidths(options);
    const extent = Math.max(whiskerWidth, medianWidth, borderWidth) / 2;
    return items.flatMap((item) => {
        const scale = yScale[item.yAxis];
        if (!scale || 'bandwidth' in scale) {
            return [];
        }
        return item.data.flatMap((point) => {
            const start = xScale(typeof point.x === 'number' ? item.categories[point.x] : point.x);
            if (start === undefined) {
                return [];
            }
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
