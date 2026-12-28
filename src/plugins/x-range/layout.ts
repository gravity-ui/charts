import clamp from 'es-toolkit/compat/clamp';

import {MIN_BAR_GAP} from '~core/shapes/bar-constants';
import {getBarBandContentSize, getBarLayout, getBarWidth} from '~core/shapes/bar-width';

import {xRangeDefaults} from './defaults';
import type {PreparedXRangeSeries} from './prepared-series';
import type {XRangeSeriesData, XRangeSeriesOptions} from './public-types';
import type {PreparedXRangeData} from './types';

export interface XRangeInterval {
    series: PreparedXRangeSeries;
    data: XRangeSeriesData;
    x: number;
    width: number;
    yValue: string | number;
    center: number;
}

type Rows = Map<string | PreparedXRangeSeries, number>;

function getXRangeRows(visibleSeries: PreparedXRangeSeries[]) {
    const rowsByY = new Map<string | number, Rows>();
    let maxRows = 1;
    for (const series of visibleSeries) {
        if (!series.grouping || !series.rowValues) {
            continue;
        }
        const key = series.groupId ?? series;
        for (const yValue of series.rowValues) {
            let rows = rowsByY.get(yValue);
            if (!rows) {
                rows = new Map();
                rowsByY.set(yValue, rows);
            }
            if (!rows.has(key)) {
                rows.set(key, rows.size);
                maxRows = Math.max(maxRows, rows.size);
            }
        }
    }
    return {rowsByY, maxRows};
}

function createBandLayout(bandSize: number, maxRows: number, options?: XRangeSeriesOptions) {
    const groupSize = getBarBandContentSize(bandSize, options?.groupPadding);
    const slotSize = groupSize / maxRows;
    const maxWidth = options?.barMaxWidth ?? xRangeDefaults.barMaxWidth;
    const slot = getBarLayout(
        [],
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

    function getSize(series: PreparedXRangeSeries) {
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

        return size;
    }

    function getOffset(rows: Rows, series: PreparedXRangeSeries) {
        const row = rows.get(series.groupId ?? series);
        return row === undefined ? 0 : (row - (rows.size - 1) / 2) * step;
    }

    function getExtents(rows: Rows, yValue: string | number, series: PreparedXRangeSeries[]) {
        // Shared rows can contain different heights, including intervals outside the X window.
        let before = 0;
        let after = 0;
        for (const item of series) {
            if (!item.grouping || !item.rowValues?.has(yValue)) {
                continue;
            }
            const offset = getOffset(rows, item);
            const {height, borderWidth} = getSize(item);
            const radius = (height + borderWidth) / 2;
            before = Math.max(before, radius - offset);
            after = Math.max(after, radius + offset);
        }
        return {before, after};
    }

    return {getSize, getOffset, getExtents, shift: 0};
}

export function layoutXRangeIntervals(
    intervals: XRangeInterval[],
    visibleSeries: PreparedXRangeSeries[],
    bandSize: number,
    range: number[],
    options?: XRangeSeriesOptions,
): PreparedXRangeData[] {
    const {rowsByY, maxRows} = getXRangeRows(visibleSeries);
    const fullBand = createBandLayout(bandSize, maxRows, options);
    const edgeBands = new Map<string | number, typeof fullBand>();
    const top = Math.min(...range);
    const bottom = Math.max(...range);
    const half = bandSize / 2;

    function getGroupBand(center: number, yValue: string | number, rows: Rows) {
        if (center < top || center > bottom || (center - half >= top && center + half <= bottom)) {
            return fullBand;
        }
        const cached = edgeBands.get(yValue);
        if (cached) {
            return cached;
        }

        // Keep neighboring Y values in their own bands. A lone group has the whole plot.
        const hasNeighbors = visibleSeries.some(
            ({rowValues}) => rowValues?.size && (rowValues.size > 1 || !rowValues.has(yValue)),
        );
        const start = hasNeighbors ? Math.max(top, center - half) : top;
        const end = hasNeighbors ? Math.min(bottom, center + half) : bottom;

        let band = fullBand;
        let {before, after} = band.getExtents(rows, yValue, visibleSeries);
        if (before + after > end - start) {
            band = createBandLayout(end - start, maxRows, options);
            ({before, after} = band.getExtents(rows, yValue, visibleSeries));
        }
        const shift = clamp(center, start + before, end - after) - center;
        const fitted = {...band, shift};
        edgeBands.set(yValue, fitted);
        return fitted;
    }

    return intervals.map(({series, data, x, width, yValue, center}) => {
        const rows = series.grouping ? rowsByY.get(yValue) : undefined;
        const band = rows && rows.size > 1 ? getGroupBand(center, yValue, rows) : fullBand;
        const {height, borderWidth} = band.getSize(series);
        const offset = rows ? band.getOffset(rows, series) : 0;
        return {
            x,
            y: center + band.shift + offset - height / 2,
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
