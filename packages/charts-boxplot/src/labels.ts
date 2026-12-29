import {
    DEFAULT_DATALABELS_PADDING,
    DEFAULT_DATALABELS_STYLE,
    createLabelMeasurer,
    getFormattedValue,
    getSymbolBounds,
} from '@gravity-ui/charts/core';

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
        (box) =>
            box.data.label !== undefined &&
            (box.data.dataLabels?.enabled ?? box.series.dataLabels.enabled),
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
            padding = DEFAULT_DATALABELS_PADDING,
            html,
            format,
            allowOverlap,
        } = box.series.dataLabels;
        const content = getFormattedValue({value: box.data.label, format});
        if (!content) continue;
        const style = styles.get(box.series.id) ?? DEFAULT_DATALABELS_STYLE;
        const {width, height, hangingOffset} = await measure(content, style, Boolean(html));
        const x = box.x - width / 2;
        const y = box.y.high - padding - height;
        const rect = {x, y, width, height};
        if (
            x < 0 ||
            y < 0 ||
            x + width > args.boundsWidth ||
            y + height > args.boundsHeight ||
            args.isOutsideBounds?.(x, y) ||
            args.isOutsideBounds?.(x + width, y + height) ||
            geometry.some((g) => overlaps(rect, g)) ||
            (!allowOverlap && labels.some((l) => overlaps(rect, l)))
        )
            continue;
        labels.push(rect);
        if (html) {
            box.htmlLabels.push({
                hoverKey: box.series.id,
                content,
                style,
                size: {width, height},
                x,
                y,
            });
        } else {
            box.svgLabels.push({
                text: content,
                style,
                size: {width, height, hangingOffset},
                textAnchor: 'start',
                x,
                y: y + hangingOffset,
            });
        }
    }
}
