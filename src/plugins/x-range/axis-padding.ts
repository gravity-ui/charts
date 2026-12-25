import {extent} from 'd3-array';
import type {AxisDomain, AxisScale} from 'd3-axis';

import type {PreparedYAxis} from '~core/axes/types';
import type {AxisPaddingPoint, MeasureBoundsArgs} from '~core/scales/axis-padding';
import type {ChartScale, ChartScaleLinear, ChartScaleTime} from '~core/scales/types';
import {getBandSize} from '~core/utils/band-size';

import type {PreparedXRangeSeries} from './prepared-series';
import type {XRangePluginOptions} from './types';

function getContinuousBand(
    series: PreparedXRangeSeries[],
    scale: ChartScaleLinear | ChartScaleTime,
) {
    const domain = series.flatMap((s) => s.data.map((point) => Number(point.y)));
    const size = getBandSize({domain, scale: scale as AxisScale<AxisDomain>});
    const [min, max] = extent(domain);
    return {size, min, max};
}

export function getXRangeBandSize(
    series: PreparedXRangeSeries[],
    scale: ChartScale,
    axis: PreparedYAxis,
) {
    if ('bandwidth' in scale) {
        return scale.bandwidth();
    }
    const {size, min, max} = getContinuousBand(series, scale);
    if (min === undefined || min !== max || !series.some((s) => s.grouping)) {
        return size;
    }

    // A single Y value may be off-center when other series share the axis.
    const center = scale(min);
    const [start, end] = scale.range();
    return Math.min(
        size,
        axis.min === undefined ? 2 * Math.abs(center - start) : size,
        axis.max === undefined ? 2 * Math.abs(center - end) : size,
    );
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

    const {size, min, max} = getContinuousBand(series, scale);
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
