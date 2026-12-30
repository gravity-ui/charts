import type {GradientBBox} from '../../utils/gradient';
import {getGradientBBox} from '../../utils/gradient';

import type {PointData} from './types';

/** A cumulative total <= 0 has no position on a logarithmic axis: its coordinate is `NaN`. */
export function hasPosition<T extends {y: number | null}>(point: T): point is T & {y: number} {
    return Number.isFinite(point.y);
}

export function getAreaBBox(
    points: PointData[],
    lineBBox = getGradientBBox(points),
): GradientBBox | null {
    if (!lineBBox) {
        return null;
    }
    const bbox = {...lineBBox};
    for (const point of points) {
        if (hasPosition(point) && !point.hiddenInLine) {
            bbox.yMin = Math.min(bbox.yMin, point.y0);
            bbox.yMax = Math.max(bbox.yMax, point.y0);
        }
    }
    return bbox;
}
