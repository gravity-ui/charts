import {scaleBand} from 'd3-scale';

import type {ChartScale} from '~core/scales/types';
import type {ChartXAxis} from '~core/types';
import {getDataCategoryValue} from '~core/utils';
import type {CornerRadii} from '~core/utils/geometry';

import type {XRangeSeriesData} from './public-types';
import type {PreparedXRangeData} from './types';

/** Before zoom, use axis order and unit category widths to identify occupied rows. */
export function createXRangeProjection(axis?: ChartXAxis | null, scale?: ChartScale) {
    if (axis?.type === 'category') {
        const categories = axis.categories ?? [];
        const band =
            scale && 'bandwidth' in scale
                ? scale
                : scaleBand().domain(categories).range([0, categories.length]);
        const position = (x: number | string) => {
            const category = getDataCategoryValue({axisDirection: 'x', categories, data: {x}});
            // An interval can start before the first category retained by xAxis.min.
            return band(category) ?? 0;
        };
        return ({x0, x1}: XRangeSeriesData) => {
            const x = position(x0);
            return {x, width: position(x1) + band.bandwidth() - x};
        };
    }

    const reversed = axis?.order === 'reverse' || axis?.order === 'sortDesc';
    const project =
        scale && 'invert' in scale ? scale : (value: number) => (reversed ? -value : value);
    return ({x0, x1}: XRangeSeriesData) => {
        const x = project(Number(x0));
        return {x, width: project(Number(x1)) - x};
    };
}

export function getXRangeBorderRadius(d: PreparedXRangeData) {
    return Math.min(d.height / 2, d.width / 2, d.series.borderRadius);
}

/** The painted contour of a range: the border is centered on the rect edge and extends outside it. */
export function getXRangeContour(d: PreparedXRangeData) {
    const radius = getXRangeBorderRadius(d);
    const halfBorder = d.borderWidth / 2;
    const outerRadius = radius ? radius + halfBorder : 0;

    return {
        x: d.x - halfBorder,
        y: d.y - halfBorder,
        width: d.width + d.borderWidth,
        height: d.height + d.borderWidth,
        borderRadius: [outerRadius, outerRadius, outerRadius, outerRadius] as CornerRadii,
    };
}
