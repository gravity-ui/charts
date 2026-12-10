import {getSeriesStackId} from '~core/series/utils';
import {getRectPath} from '~core/shapes/utils';

import type {BarXSeries} from './public-types';
import type {PreparedBarXData} from './types';

interface BarXStackSeries extends Pick<BarXSeries, 'yAxis' | 'stackId' | 'stacking'> {
    resolvedStackId?: string;
}

export function getBarXStackKey(series: BarXStackSeries) {
    return JSON.stringify([series.yAxis ?? 0, getSeriesStackId(series)]);
}

export function getBarXRect(d: PreparedBarXData) {
    const y = d.y - (d.extendsUp ? d.valueEndPadding : 0);
    const height = d.height + d.valueEndPadding;
    const radius = d.isStackEnd ? Math.min(height, d.width / 2, d.series.borderRadius) : 0;
    return {
        x: d.x,
        y,
        width: d.width,
        height,
        borderRadius: d.extendsUp ? [radius, radius, 0, 0] : [0, 0, radius, radius],
    };
}

export function getBarXPaths(d: PreparedBarXData) {
    const rect = getBarXRect(d);
    const {y, height} = rect;
    const radius = Math.max(...rect.borderRadius);
    const outer = getRectPath(rect).toString();

    if (!d.borderWidth || d.height <= 2 * d.borderWidth) {
        return {fill: outer, border: ''};
    }

    const width = d.width - 2 * d.borderWidth;
    const innerHeight = height - 2 * d.borderWidth;
    const innerRadius = Math.min(Math.max(radius - d.borderWidth, 0), innerHeight);
    const inner = getRectPath({
        x: d.x + d.borderWidth,
        y: y + d.borderWidth,
        width,
        height: innerHeight,
        borderRadius: d.extendsUp
            ? [innerRadius, innerRadius, 0, 0]
            : [0, 0, innerRadius, innerRadius],
    }).toString();

    // The border stays inside the outer contour. A centered border path would
    // expand its bounds and reduce the visible gaps between stacked segments.
    return {fill: inner, border: `${outer} ${inner}`};
}
