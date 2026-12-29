import memoize from 'es-toolkit/compat/memoize';

import type {RectLegendSymbolOptions} from '../../types';
import {SymbolType} from '../constants';
import type {PointMarkerOptions} from '../types/chart/marker';
import {getSymbolBBoxWidth} from '../utils';
import {merge} from '../utils/merge';
import {getUniqId} from '../utils/misc';

import {DEFAULT_LEGEND_SYMBOL_PADDING, DEFAULT_LEGEND_SYMBOL_SIZE} from './constants';
import {deriveSeries} from './seriesRegistry';
import type {
    BasePreparedSeries,
    PathLegendSymbol,
    PreparedLegendSymbol,
    PreparedSeries,
    PreparedSeriesMarker,
} from './types';

export function prepareNormalMarker(
    defaults: PreparedSeriesMarker['states']['normal'],
    typeMarker?: PointMarkerOptions,
    seriesMarker?: PointMarkerOptions,
): PreparedSeriesMarker['states']['normal'] {
    const marker = merge({...defaults}, typeMarker, seriesMarker);
    marker.color = seriesMarker?.color || typeMarker?.color || defaults.color || undefined;
    return marker;
}

export const getActiveLegendItems = (series: Pick<BasePreparedSeries, 'legend' | 'visible'>[]) => {
    return [
        ...new Set(
            series.filter((s) => s.legend.enabled && s.visible).map((s) => s.legend.groupId),
        ),
    ];
};

export const getAllLegendItems = (series: Pick<BasePreparedSeries, 'legend'>[]) => {
    return [...new Set(series.filter((s) => s.legend.enabled).map((s) => s.legend.groupId))];
};

export function prepareLegendSymbol(
    series: {legend?: {symbol?: RectLegendSymbolOptions | PathLegendSymbol}},
    symbolType?: `${SymbolType}`,
): PreparedLegendSymbol {
    const symbolOptions = series.legend?.symbol || {};
    const width = symbolOptions?.width || DEFAULT_LEGEND_SYMBOL_SIZE;
    const type = symbolType || SymbolType.Circle;

    return {
        shape: 'symbol',
        symbolType: type,
        width,
        bboxWidth: getSymbolBBoxWidth({symbolSize: Math.pow(width, 2), symbolType: type}),
        padding: symbolOptions?.padding || DEFAULT_LEGEND_SYMBOL_PADDING,
    };
}

const getCommonStackId = memoize(getUniqId);

export interface SeriesStack {
    stackId?: string;
    resolvedStackId?: string;
    stacking?: 'normal' | 'percent';
}

export function getSeriesStackId(series: SeriesStack) {
    let stackId = series.resolvedStackId ?? series.stackId;

    if (!stackId) {
        stackId = series.stacking ? getCommonStackId() : getUniqId();
    }

    return stackId;
}

export const getVisibleSeries = ({
    preparedSeries,
    activeLegendItems,
}: {
    preparedSeries: PreparedSeries[];
    activeLegendItems: string[];
}) => {
    return preparedSeries.map((singleSeries) => {
        if (singleSeries.legend.enabled) {
            return deriveSeries(singleSeries, {
                ...singleSeries,
                visible: activeLegendItems.includes(singleSeries.legend.groupId),
            });
        }

        return singleSeries;
    });
};
