import {
    DEFAULT_DATALABELS_PADDING,
    DEFAULT_DATALABELS_STYLE,
    createLabelMeasurer,
    getFormattedValue,
    getLayerLabelRects,
    isLabelsOverlapping,
} from '@gravity-ui/charts/core';

import type {Box, BoxplotPlugin} from './types.js';

function obstacles(box: Box) {
    const {bounds} = box.marker;
    const {x, y, rect, borderWidth, whiskers, median} = box;
    const rects = [];
    if (rect.height > 0) {
        rects.push({
            x: rect.x - borderWidth / 2,
            y: rect.y - borderWidth / 2,
            size: {width: rect.width + borderWidth, height: rect.height + borderWidth},
        });
    }
    for (const {start, end, width: stroke} of [...whiskers, median]) {
        if (!stroke) {
            continue;
        }
        // A butt cap ends at the endpoint. Only expand perpendicular to the segment.
        const dx = start[0] === end[0] ? stroke : 0;
        const dy = start[1] === end[1] ? stroke : 0;
        rects.push({
            x: Math.min(start[0], end[0]) - dx / 2,
            y: Math.min(start[1], end[1]) - dy / 2,
            size: {
                width: Math.abs(start[0] - end[0]) + dx,
                height: Math.abs(start[1] - end[1]) + dy,
            },
        });
    }
    const top = Math.min(y.high, y.low, ...rects.map((obstacle) => obstacle.y));
    for (const cy of box.outliers) {
        rects.push({
            x: x - bounds.left,
            y: cy - bounds.top,
            size: {width: bounds.left + bounds.right, height: bounds.top + bounds.bottom},
        });
    }
    if (box.clip) {
        const {top: start, height} = box.clip;
        for (const obstacle of rects) {
            const bottom = Math.min(start + height, obstacle.y + obstacle.size.height);
            obstacle.y = Math.max(start, obstacle.y);
            obstacle.size.height = Math.max(0, bottom - obstacle.y);
        }
    }
    return {box, top, rects};
}

type LayoutArgs = Parameters<BoxplotPlugin['layers']['prepareData']>[0];

export async function layoutLabels(boxes: Box[], args: LayoutArgs) {
    const hasLabel = (box: Box) =>
        box.data.label !== undefined &&
        (box.data.dataLabels?.enabled ?? box.series.dataLabels.enabled);
    if (!boxes.some(hasLabel)) {
        return;
    }
    const geometry = boxes.map(obstacles);
    const painted = geometry.flatMap(({rects}) => rects.filter(({size}) => size.height > 0));
    const labels = getLayerLabelRects(args.otherLayers ?? []);

    const measure = createLabelMeasurer({resolveFont: args.resolveFont});
    const styles = new Map(
        args.series.map((series) => [
            series.id,
            {...DEFAULT_DATALABELS_STYLE, ...series.dataLabels.style},
        ]),
    );
    for (const {box, top: paintedTop} of geometry) {
        if (!hasLabel(box)) {
            continue;
        }
        const {
            padding = DEFAULT_DATALABELS_PADDING,
            html,
            format,
            allowOverlap,
        } = box.series.dataLabels;
        const content = getFormattedValue({value: box.data.label, format});
        if (!content) {
            continue;
        }
        const style = styles.get(box.series.id) ?? DEFAULT_DATALABELS_STYLE;
        const {width, height, hangingOffset} = await measure(content, style, Boolean(html));
        const x = box.x - width / 2;
        const upperWhisker = Math.min(box.y.high, box.y.low);
        const y = Math.min(upperWhisker - padding, paintedTop) - height;
        const rect = {x, y, size: {width, height}};
        const {top = 0, height: plotHeight = args.boundsHeight} = box.clip ?? {};
        if (
            x < 0 ||
            y < top ||
            x + width > args.boundsWidth ||
            y + height > top + plotHeight ||
            args.isOutsideBounds?.(x, y) ||
            args.isOutsideBounds?.(x + width, y + height) ||
            painted.some((g) => isLabelsOverlapping(rect, g)) ||
            (!allowOverlap && labels.some((l) => isLabelsOverlapping(rect, l)))
        ) {
            continue;
        }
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
