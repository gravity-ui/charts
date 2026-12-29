import {
    calculateNumericProperty,
    getBarBandContentSize,
    getStrokedBarLayout,
    getSymbolBounds,
    getUniqId,
} from '@gravity-ui/charts/core';

import {boxplotDefaults, getMarkerGeometry, getStrokeWidths} from './defaults.js';
import {layoutLabels} from './labels.js';
import type {Box, BoxplotPlugin, Segment} from './types.js';

function horizontal(x: number, y: number, length: number, width: number): Segment {
    return {start: [x - length / 2, y], end: [x + length / 2, y], width};
}

function getMedianChordLength(width: number, height: number, radius: number, offset: number) {
    const dy = Math.max(0, radius - Math.min(offset, height - offset));
    return width - 2 * (radius - Math.sqrt(Math.max(0, radius ** 2 - dy ** 2)));
}

export const prepareData: BoxplotPlugin['layers']['prepareData'] = async (args) => {
    const {series, xScale, yScale, seriesOptions, split, yAxis, boundsWidth, boundsHeight} = args;
    const renderData: Box[] = [];
    if (!xScale || !('bandwidth' in xScale) || !yScale || boundsWidth <= 0 || boundsHeight <= 0) {
        return {renderData};
    }
    const options = seriesOptions.boxplot;
    const {
        groupPadding = boxplotDefaults.groupPadding,
        barPadding = boxplotDefaults.barPadding,
        barMaxWidth = boxplotDefaults.barMaxWidth,
    } = options ?? {};
    const group = getBarBandContentSize(xScale.step(), groupPadding);
    if (group <= 0) {
        return {renderData};
    }
    const geometry = getMarkerGeometry(options);
    const marker = {...geometry, bounds: getSymbolBounds(geometry)};
    const {whiskerWidth, medianWidth, borderWidth: requestedBorderWidth} = getStrokeWidths(options);
    const capWidth = options?.whiskers?.capWidth ?? boxplotDefaults.whiskers.capWidth;
    const clips =
        split && split.plots.length > 1
            ? split.plots.map(({top, height}) => ({
                  id: getUniqId(),
                  top,
                  height,
                  width: boundsWidth,
              }))
            : undefined;
    const getPlotIndex = (axis: number) => yAxis?.[axis]?.plotIndex ?? 0;
    const counts = new Map<number, number>();
    const indexes = new Map<number, number>();
    for (const item of series) {
        const plotIndex = getPlotIndex(item.yAxis);
        counts.set(plotIndex, (counts.get(plotIndex) ?? 0) + 1);
    }
    for (const item of series) {
        const scale = yScale[item.yAxis];
        if (!scale || 'bandwidth' in scale) {
            continue;
        }
        const plotIndex = getPlotIndex(item.yAxis);
        const plot = split?.plots[plotIndex];
        if (plot && plot.height <= 0) {
            continue;
        }
        const top = plot?.top ?? 0;
        const clip = clips?.[plotIndex];
        const project = (value: number) => scale(value) + top;
        const count = counts.get(plotIndex) ?? 1;
        const index = indexes.get(plotIndex) ?? 0;
        indexes.set(plotIndex, index + 1);
        const {width, step, borderWidth} = getStrokedBarLayout(
            group / count,
            barPadding,
            barMaxWidth,
            requestedBorderWidth,
        );
        const offset = (index - (count - 1) / 2) * step;
        const cap = Math.min(width, calculateNumericProperty({value: capWidth, base: width}) ?? 0);

        for (const data of item.data) {
            const start = xScale(typeof data.x === 'number' ? item.categories[data.x] : data.x);
            if (start === undefined) {
                continue;
            }
            const center = start + xScale.bandwidth() / 2;
            const x = center + offset;
            const y = {
                high: project(data.high),
                q3: project(data.q3),
                median: project(data.median),
                q1: project(data.q1),
                low: project(data.low),
            };
            const height = Math.abs(y.q1 - y.q3);
            // A median on a quartile needs a visible chord even on a fully rounded box.
            const offsetY = Math.abs(y.median - y.q3);
            const minChord = offsetY === 0 || offsetY === height ? medianWidth : 0;
            const radius = Math.min(
                item.borderRadius,
                Math.max(0, width - minChord) / 2,
                height / 2,
            );
            const length = getMedianChordLength(width, height, radius, offsetY);
            const whiskers: Segment[] = [];
            if (whiskerWidth > 0 && data.low !== data.high) {
                for (const [end, edge] of [
                    [y.high, y.q3],
                    [y.low, y.q1],
                ]) {
                    if (end !== edge) {
                        whiskers.push({start: [x, edge], end: [x, end], width: whiskerWidth});
                    }
                    if (cap > 0) {
                        whiskers.push(horizontal(x, end, cap, whiskerWidth));
                    }
                }
            }
            renderData.push({
                series: item,
                data,
                color: data.color || item.color,
                x,
                center,
                y,
                rect: {
                    x: x - width / 2,
                    y: Math.min(y.q1, y.q3),
                    width,
                    height,
                    borderRadius: [radius, radius, radius, radius],
                },
                whiskers,
                borderWidth,
                clip,
                median: horizontal(x, y.median, length, medianWidth),
                marker,
                outliers: data.outliers?.map(project) ?? [],
                svgLabels: [],
                htmlLabels: [],
                markers: [],
                annotations: [],
                getHoverMarkers: () => [],
            });
        }
    }
    if (!args.isRangeSlider) {
        await layoutLabels(renderData, args);
    }
    return {renderData};
};
