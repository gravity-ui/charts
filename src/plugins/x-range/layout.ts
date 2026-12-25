import {MIN_BAR_GAP} from '~core/shapes/bar-constants';
import {getBarBandContentSize, getBarSlotLayout, getBarWidth} from '~core/shapes/bar-width';

import {xRangeDefaults} from './defaults';
import type {PreparedXRangeSeries} from './prepared-series';
import type {XRangeSeries, XRangeSeriesData, XRangeSeriesOptions} from './public-types';
import type {PreparedXRangeData} from './types';

export function getXRangeYValues(series: readonly Pick<XRangeSeries, 'data'>[]) {
    return series.flatMap((s) => s.data.map((point) => Number(point.y)));
}

export interface XRangeInterval {
    series: PreparedXRangeSeries;
    data: XRangeSeriesData;
    x: number;
    width: number;
    yValue: string | number;
    center: number;
}

export function layoutXRangeIntervals(
    intervals: XRangeInterval[],
    bandSize: number,
    options?: XRangeSeriesOptions,
): PreparedXRangeData[] {
    const rowsByY = new Map<string | number, Map<string | PreparedXRangeSeries, number>>();
    let maxRows = 1;
    for (const {series, yValue} of intervals) {
        if (!series.grouping) {
            continue;
        }

        let rows = rowsByY.get(yValue);
        if (!rows) {
            rows = new Map();
            rowsByY.set(yValue, rows);
        }
        const key = series.groupId ?? series;
        if (!rows.has(key)) {
            rows.set(key, rows.size);
            maxRows = Math.max(maxRows, rows.size);
        }
    }

    const groupSize = getBarBandContentSize(bandSize, options?.groupPadding);
    const slotSize = groupSize / maxRows;
    const maxWidth = options?.barMaxWidth ?? xRangeDefaults.barMaxWidth;
    const slot = getBarSlotLayout(
        slotSize,
        options?.barPadding ?? xRangeDefaults.barPadding,
        maxWidth,
    );
    // Keep dense rows inside the band even when the minimum bar and gap no longer fit.
    const step = Math.min(slot.width + slot.gap, bandSize / maxRows);
    const maxOuterHeight = step - Math.min(MIN_BAR_GAP, step / 2);
    const sizes = new Map<
        PreparedXRangeSeries,
        Pick<PreparedXRangeData, 'height' | 'borderWidth'>
    >();

    return intervals.map(({series, data, x, width, yValue, center}) => {
        let size = sizes.get(series);
        if (!size) {
            const available = series.grouping ? slotSize : groupSize;
            let height = getBarWidth(available, series.barPadding, maxWidth);
            let {borderWidth} = series;
            if (series.grouping) {
                // Include the centered stroke in the row height and keep the fill visible.
                const outerHeight = Math.min(height, maxOuterHeight);
                borderWidth = borderWidth > 0 && 2 * borderWidth < outerHeight ? borderWidth : 0;
                height = outerHeight - borderWidth;
            }
            size = {height, borderWidth};
            sizes.set(series, size);
        }

        const {height, borderWidth} = size;
        const rows = series.grouping ? rowsByY.get(yValue) : undefined;
        const row = rows?.get(series.groupId ?? series);
        const offset = rows && row !== undefined ? (row - (rows.size - 1) / 2) * step : 0;
        return {
            x,
            y: center + offset - height / 2,
            width,
            height,
            borderWidth,
            color: data.color || series.color,
            data,
            series,
            htmlLabels: [],
            svgLabels: [],
            markers: [],
            getHoverMarkers: () => [],
            annotations: [],
        };
    });
}
