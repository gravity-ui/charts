import {
    DEFAULT_DATALABELS_PADDING,
    DEFAULT_DATALABELS_STYLE,
    createLabelMeasurer,
    getFormattedValue,
    getSymbolBounds,
} from '@gravity-ui/charts/plugin';

import type {Box, BoxplotPlugin} from './types.js';

interface Rect {
    x: number;
    y: number;
    width: number;
    height: number;
}

function overlaps(a: Rect, b: Rect) {
    return (
        a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
    );
}

function obstacles(box: Box, bounds: ReturnType<typeof getSymbolBounds>): Rect[] {
    const {x, y, width, height, borderWidth, whiskers, median} = box;
    return [
        {
            x: x - (width + borderWidth) / 2,
            y: Math.min(y.q1, y.q3) - borderWidth / 2,
            width: width + borderWidth,
            height: height + borderWidth,
        },
        ...[...whiskers, median].map(({start, end, width: stroke}) => ({
            x: Math.min(start[0], end[0]) - stroke / 2,
            y: Math.min(start[1], end[1]) - stroke / 2,
            width: Math.abs(start[0] - end[0]) + stroke,
            height: Math.abs(start[1] - end[1]) + stroke,
        })),
        ...box.outliers.map((cy) => ({
            x: x - bounds.left,
            y: cy - bounds.top,
            width: bounds.left + bounds.right,
            height: bounds.top + bounds.bottom,
        })),
    ];
}

type LayoutArgs = Parameters<BoxplotPlugin['layers']['prepareData']>[0];

export async function layoutLabels(boxes: Box[], args: LayoutArgs) {
    const enabled = boxes.filter(
        (box) => box.data.dataLabels?.enabled ?? box.series.dataLabels.enabled,
    );
    if (!enabled.length) return;
    const markerBounds = getSymbolBounds(enabled[0].marker);
    const geometry = boxes.flatMap((box) => obstacles(box, markerBounds));
    const labels: Rect[] = [];
    for (const layer of args.otherLayers ?? []) {
        for (const label of layer.htmlLabels) labels.push({x: label.x, y: label.y, ...label.size});
        for (const label of layer.svgLabels ?? []) {
            const anchor = {start: 0, middle: 0.5, end: 1}[label.textAnchor];
            labels.push({
                x: label.x - label.size.width * anchor,
                y: label.y - (label.size.hangingOffset ?? 0),
                ...label.size,
            });
        }
    }

    const measure = createLabelMeasurer({resolveFont: args.resolveFont});
    const styles = new Map(
        args.series.map((series) => [
            series.id,
            {...DEFAULT_DATALABELS_STYLE, ...series.dataLabels.style},
        ]),
    );
    for (const box of enabled) {
        const {
            statistic = 'median',
            padding = DEFAULT_DATALABELS_PADDING,
            html,
            format,
            allowOverlap,
        } = box.series.dataLabels;
        const content = getFormattedValue({value: box.data[statistic], format});
        if (!content) continue;
        const style = styles.get(box.series.id) ?? DEFAULT_DATALABELS_STYLE;
        const {width, height, hangingOffset} = await measure(content, style, Boolean(html));
        const y = box.y[statistic];
        const left = box.x - box.width / 2 - padding - width;
        const right = box.x + box.width / 2 + padding;
        const candidates = (box.leftHalf ? [left, right] : [right, left]).map((x) => ({
            x,
            y: y - height / 2,
            width,
            height,
        }));
        if (statistic === 'high' || statistic === 'low') {
            const highOnTop = box.y.high <= box.y.low;
            const above = statistic === 'high' ? highOnTop : !highOnTop;
            candidates.unshift({
                x: box.x - width / 2,
                y: above ? y - padding - height : y + padding,
                width,
                height,
            });
        }
        const rect = candidates.find(
            (r) =>
                r.x >= 0 &&
                r.y >= 0 &&
                r.x + width <= args.boundsWidth &&
                r.y + height <= args.boundsHeight &&
                !args.isOutsideBounds?.(r.x, r.y) &&
                !args.isOutsideBounds?.(r.x + width, r.y + height) &&
                !geometry.some((g) => overlaps(r, g)) &&
                (allowOverlap || !labels.some((l) => overlaps(r, l))),
        );
        if (!rect) continue;
        labels.push(rect);
        if (html) {
            box.htmlLabels.push({
                hoverKey: box.series.id,
                content,
                style,
                size: {width, height},
                x: rect.x,
                y: rect.y,
            });
        } else {
            box.svgLabels.push({
                text: content,
                style,
                size: {width, height, hangingOffset},
                textAnchor: 'start',
                x: rect.x,
                y: rect.y + hangingOffset,
            });
        }
    }
}
