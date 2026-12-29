import {
    MIN_BAR_GAP,
    calculateNumericProperty,
    getBarBandContentSize,
    getBarWidth,
} from '@gravity-ui/charts/plugin';

import {layoutLabels} from './labels.js';
import {resolveOptions} from './series.js';
import type {Box, BoxplotPlugin, Segment} from './types.js';

function horizontal(x: number, y: number, length: number, width: number): Segment {
    return {start: [x - length / 2, y], end: [x + length / 2, y], width};
}

// Shorten the median to the chord of the rounded rectangle at its actual Y.
function medianWidth(width: number, height: number, radius: number, offset: number) {
    const dy = Math.max(0, radius - Math.min(offset, height - offset));
    return width - 2 * (radius - Math.sqrt(Math.max(0, radius ** 2 - dy ** 2)));
}

export const prepareData: BoxplotPlugin['layers']['prepareData'] = async (args) => {
    const {series, xScale, yScale, seriesOptions, split, yAxis, boundsWidth, boundsHeight} = args;
    const renderData: Box[] = [];
    if (!xScale || !('bandwidth' in xScale) || !yScale || boundsWidth <= 0 || boundsHeight <= 0)
        return {renderData};
    const options = resolveOptions(seriesOptions.boxplot);
    const group = getBarBandContentSize(xScale.step(), options.groupPadding);
    if (group <= 0) return {renderData};
    const counts = new Map<number, number>();
    const indexes = new Map<number, number>();
    for (const item of series) counts.set(item.yAxis, (counts.get(item.yAxis) ?? 0) + 1);
    for (const item of series) {
        const scale = yScale[item.yAxis];
        if (!scale || 'bandwidth' in scale) continue;
        const top = split?.plots[yAxis?.[item.yAxis]?.plotIndex ?? 0]?.top ?? 0;
        const project = (value: number) => scale(value) + top;
        const count = counts.get(item.yAxis) ?? 1;
        const index = indexes.get(item.yAxis) ?? 0;
        indexes.set(item.yAxis, index + 1);
        const slot = group / count;
        const width = Math.min(slot, getBarWidth(slot, options.barPadding, options.barMaxWidth));
        const gap = Math.min(slot - width, Math.max(MIN_BAR_GAP, slot * options.barPadding));
        const offset = (index - (count - 1) / 2) * (width + gap);
        const {lineWidth, capWidth} = options.whiskers;
        const cap = Math.min(width, calculateNumericProperty({value: capWidth, base: width}) ?? 0);

        for (const data of item.data) {
            const start = xScale(typeof data.x === 'number' ? item.categories[data.x] : data.x);
            if (start === undefined) continue;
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
            const radius = Math.min(item.borderRadius, width / 2, height / 2);
            const length = medianWidth(width, height, radius, Math.abs(y.median - y.q3));
            const whiskers: Segment[] = [];
            if (lineWidth > 0 && data.low !== data.high) {
                for (const [end, edge] of [
                    [y.high, y.q3],
                    [y.low, y.q1],
                ]) {
                    if (end !== edge)
                        whiskers.push({start: [x, edge], end: [x, end], width: lineWidth});
                    if (cap > 0) whiskers.push(horizontal(x, end, cap, lineWidth));
                }
            }
            renderData.push({
                series: item,
                data,
                color: data.color || item.color,
                x,
                center,
                leftHalf: offset < 0,
                y,
                width,
                height,
                radius,
                whiskers,
                borderWidth: options.borderWidth,
                median: horizontal(x, y.median, length, options.median.lineWidth),
                marker: options.marker,
                outliers: data.outliers?.map(project) ?? [],
                svgLabels: [],
                htmlLabels: [],
                markers: [],
                annotations: [],
                getHoverMarkers: () => [],
            });
        }
    }
    if (!args.isRangeSlider) await layoutLabels(renderData, args);
    return {renderData};
};
