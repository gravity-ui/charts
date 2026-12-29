import {extent} from 'd3-array';
import type {AxisDomain, AxisScale} from 'd3-axis';

import type {PreparedYAxis} from '~core/axes/types';
import type {AxisPaddingPoint, MeasureBoundsArgs} from '~core/scales/axis-padding';
import type {ChartScale, ChartScaleLinear, ChartScaleTime} from '~core/scales/types';
import {getSeriesAxisRequirements} from '~core/series/axis-policies';
import type {PreparedSeriesPeer} from '~core/series/plugin';
import {getBandSize} from '~core/utils/band-size';

import type {PreparedXRangeSeries} from './prepared-series';
import type {XRangePluginOptions} from './types';

function getContinuousBand(
    series: PreparedXRangeSeries[],
    scale: ChartScaleLinear | ChartScaleTime,
    grouped: boolean,
) {
    const [start, end] = scale.domain();
    // On a point domain, all off-screen neighbors project to the same pixel.
    const useFullSpacing = grouped && Number(start) !== Number(end);
    const domain = series.flatMap((s) =>
        useFullSpacing && s.rowValues
            ? Array.from(s.rowValues, Number)
            : s.data.map((point) => Number(point.y)),
    );
    const size = getBandSize({domain, scale: scale as AxisScale<AxisDomain>});
    return {size, domain};
}

export function getXRangeBandSize(
    series: PreparedXRangeSeries[],
    scale: ChartScale,
    axis: PreparedYAxis,
    allSeries: readonly PreparedSeriesPeer[] = series,
) {
    if ('bandwidth' in scale) {
        return scale.bandwidth();
    }
    const grouped = series.some((s) => s.grouping);
    const {size, domain} = getContinuousBand(series, scale, grouped);
    if (!grouped || (axis.min !== undefined && axis.max !== undefined)) {
        return size;
    }
    const [min, max] = extent(domain);
    if (min === undefined || min !== max) {
        return size;
    }

    const center = scale(min);
    const [start, end] = scale.range();
    const available = Math.min(
        size,
        axis.min === undefined ? 2 * Math.abs(center - start) : size,
        axis.max === undefined ? 2 * Math.abs(center - end) : size,
    );
    if (available === 0 || available === size) {
        return size;
    }

    const axisSeries = allSeries.filter((s) => ('yAxis' in s ? s.yAxis : 0) === 0);
    return getSeriesAxisRequirements(axisSeries, 'y').fixedDomain ? size : available;
}

export function measureXRangeBounds({
    series,
    yScale: [scale],
    expandableAxes,
}: MeasureBoundsArgs<PreparedXRangeSeries, XRangePluginOptions>): AxisPaddingPoint[] {
    const edges = expandableAxes.y[0];
    if (!edges || !scale || !('invert' in scale) || !series.some((s) => s.grouping)) {
        return [];
    }

    const {size} = getContinuousBand(series, scale, true);
    // Only the current window may expand the Y domain.
    const [min, max] = extent(series.flatMap((s) => s.data.map((point) => Number(point.y))));
    if (!size || min === undefined || max === undefined) {
        return [];
    }

    const [start, end] = scale.range();
    const span = Math.abs(end - start);
    const half = size / 2;
    const extraMin = edges.min ? Math.max(0, half - Math.abs(scale(min) - start)) : 0;
    const extraMax = edges.max ? Math.max(0, half - Math.abs(scale(max) - end)) : 0;
    if (!extraMin && !extraMax) {
        return [];
    }

    // Expanding the domain shrinks the projected band by the same ratio.
    const radius = (half * span) / (span + extraMin + extraMax);
    return (min === max ? [min] : [min, max]).map((value) => ({
        x: 0,
        y: scale(value),
        yAxis: 0,
        left: 0,
        right: 0,
        top: radius,
        bottom: radius,
    }));
}
