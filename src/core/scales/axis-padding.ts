import {group} from 'd3-array';
import {scaleLinear} from 'd3-scale';

import {getAutomaticTickValues} from '../../components/AxisY/utils';
import type {PreparedAxis, PreparedXAxis, PreparedYAxis} from '../axes/types';
import type {PreparedSplit} from '../layout/split-types';
import type {AxisDomainValue} from '../series/axis-contract';
import {getSeriesAxisRequirements} from '../series/axis-policies';
import {getSeriesPlugin} from '../series/seriesRegistry';
import type {PreparedSeries, PreparedSeriesOptions} from '../series/types';
import type {ChartMargin} from '../types';
import {getOnlyVisibleSeries} from '../utils';
import {getTicksCountByPixelInterval, shouldSyncAxisWithPrimary} from '../utils/axis/common';
import type {FontResolver} from '../utils/font';
import {calculateNumericProperty} from '../utils/math';

import {getVisualPadding} from './axis-padding-options';
import type {ChartScale, ChartScaleLinear} from './types';
import {clusterYAxes} from './utils';
import {
    getDomainMaxAlignedToEndTick,
    getDomainMinAlignedToStartTick,
    getDomainSyncedToPrimaryTicks,
} from './y-scale';

/** Paint extents and centers projected once, before domain expansion, in plot-local pixels. */
export interface AxisPaddingPoint extends ChartMargin {
    x: number;
    y: number;
    yAxis: number;
    /** The geometry can use a placement fallback if the fit leaves too little room for data. */
    optional?: boolean;
}

export interface PrepareAxisPaddingArgs<
    TSeries = PreparedSeries,
    TOptions = PreparedSeriesOptions,
> {
    split: PreparedSplit;
    resolveFont?: FontResolver;
    series: TSeries[];
    seriesOptions?: TOptions;
    xAxis: PreparedXAxis;
    yAxis: PreparedYAxis[];
    xScale: ChartScale;
    yScale: (ChartScale | undefined)[];
}

interface ExpandableEdge {
    /** This edge requests geometry-based padding in the axis settings. */
    autoPadding: boolean;
}

interface ExpandableAxis {
    min?: ExpandableEdge;
    max?: ExpandableEdge;
}

export interface MeasureBoundsArgs<
    TSeries = PreparedSeries,
    TOptions = PreparedSeriesOptions,
> extends PrepareAxisPaddingArgs<TSeries, TOptions> {
    /** Axes with at least one adjustable end. Y entries retain the indices of yAxis. */
    expandableAxes: {
        x?: ExpandableAxis;
        y: readonly (ExpandableAxis | undefined)[];
    };
}

interface PaddingConstraint {
    value: number;
    before: number;
    after: number;
    optional?: boolean;
}

function canFit(axis: PreparedAxis) {
    return axis.type !== 'category' && (axis.min === undefined || axis.max === undefined);
}

function getExpandableEdges(axis: PreparedAxis): ExpandableAxis {
    return {
        min: axis.min === undefined ? {autoPadding: axis.padding?.min === 'auto'} : undefined,
        max: axis.max === undefined ? {autoPadding: axis.padding?.max === 'auto'} : undefined,
    };
}

function hasPadding(axis: PreparedAxis) {
    return (
        axis.type !== 'category' &&
        ((axis.min === undefined && getVisualPadding(axis.padding?.min) !== undefined) ||
            (axis.max === undefined && getVisualPadding(axis.padding?.max) !== undefined))
    );
}

function fitAxis(args: {
    domainValues?: AxisDomainValue[];
    axis: PreparedAxis;
    direction: 'x' | 'y';
    scale: ChartScale;
    series: PreparedSeries[];
    points: AxisPaddingPoint[];
    primaryTicksCount?: number;
    syncTicks?: boolean;
}) {
    const {axis, direction, scale, series, points} = args;
    if ((!hasPadding(axis) && !points.length && !args.syncTicks) || !('invert' in scale)) {
        return;
    }
    const minOption = axis.min === undefined ? getVisualPadding(axis.padding?.min) : undefined;
    const maxOption = axis.max === undefined ? getVisualPadding(axis.padding?.max) : undefined;
    const range = scale.range();
    const lo = Math.min(...range);
    const hi = Math.max(...range);
    const span = hi - lo;
    const domain = scale.domain().map(Number);
    if (
        !Number.isFinite(span) ||
        span <= 1 ||
        !domain.every(Number.isFinite) ||
        domain[0] >= domain[1]
    ) {
        return;
    }

    const reversed = range[0] > range[1];
    const beforeOption = reversed ? maxOption : minOption;
    const afterOption = reversed ? minOption : maxOption;
    const beforeFree = reversed ? axis.max === undefined : axis.min === undefined;
    const afterFree = reversed ? axis.min === undefined : axis.max === undefined;
    const beforeExtent = direction === 'x' ? 'left' : 'top';
    const afterExtent = direction === 'x' ? 'right' : 'bottom';
    const beforeConfigured =
        beforeOption === 'auto' ||
        (calculateNumericProperty({value: beforeOption, base: span}) ?? 0) > 0;
    const afterConfigured =
        afterOption === 'auto' ||
        (calculateNumericProperty({value: afterOption, base: span}) ?? 0) > 0;
    const beforeEnabled =
        beforeConfigured || (beforeFree && points.some((p) => p[beforeExtent] > 0));
    const afterEnabled = afterConfigured || (afterFree && points.some((p) => p[afterExtent] > 0));
    if (!beforeEnabled && !afterEnabled && !args.syncTicks) {
        return;
    }
    // Keep at least one pixel for data even when requested extents exceed the axis length.
    const limit = span - 1;
    const originalInverse =
        axis.type === 'datetime' ? scaleLinear().domain(domain).range(range) : scale;
    const constraints: PaddingConstraint[] = [];
    for (const point of points) {
        const extentLimit = point.optional ? Infinity : limit;
        const before = beforeFree ? Math.min(extentLimit, point[beforeExtent]) : 0;
        const after = afterFree ? Math.min(extentLimit, point[afterExtent]) : 0;
        if (before > 0 || after > 0) {
            constraints.push({
                value: Number(originalInverse.invert(point[direction])),
                before,
                after,
                optional: point.optional,
            });
        }
    }
    if (beforeOption !== undefined && beforeOption !== 'auto') {
        constraints.push({
            value: Number(originalInverse.invert(lo)),
            before: Math.min(
                limit,
                calculateNumericProperty({value: beforeOption, base: span}) ?? 0,
            ),
            after: 0,
        });
    }
    if (afterOption !== undefined && afterOption !== 'auto') {
        constraints.push({
            value: Number(originalInverse.invert(hi)),
            before: 0,
            after: Math.min(limit, calculateNumericProperty({value: afterOption, base: span}) ?? 0),
        });
    }

    const hasOptionalConstraints = constraints.some((constraint) => constraint.optional);
    // Leave at least a quarter of the axis for data before tick rounding.
    const optionalLimit = Math.min(limit, span * 0.75);

    // Symbol measurement is cached above. Reproject only its centers when outward tick
    // rounding changes the opposite end and slightly reduces the space there.
    for (let pass = 0; pass < 8; pass++) {
        let before = 0;
        let after = 0;
        let exhausted = false;
        const projected = constraints.map((c) => ({...c, position: (scale(c.value) - lo) / span}));
        for (let iteration = 0; iteration < 32; iteration++) {
            let nextBefore = before;
            let nextAfter = after;
            for (const c of projected) {
                if (beforeEnabled && c.before > 0 && c.position < 1) {
                    nextBefore = Math.max(
                        nextBefore,
                        (c.before - c.position * span + after * c.position) / (1 - c.position),
                    );
                }
                if (afterEnabled && c.after > 0 && c.position > 0) {
                    nextAfter = Math.max(
                        nextAfter,
                        (c.after - (1 - c.position) * span + before * (1 - c.position)) /
                            c.position,
                    );
                }
            }
            if (hasOptionalConstraints && nextBefore + nextAfter >= optionalLimit) {
                // Retry from the original domain so over-budget labels do not squeeze the data.
                scale.domain(domain);
                fitAxis({...args, points: points.filter((point) => !point.optional)});
                return;
            }
            nextBefore = Math.min(limit, nextBefore);
            nextAfter = Math.min(limit, nextAfter);
            if (nextBefore + nextAfter > limit) {
                before = limit * (nextBefore / (nextBefore + nextAfter));
                after = limit - before;
                exhausted = true;
                break;
            }
            const delta = nextBefore - before + nextAfter - after;
            before = nextBefore;
            after = nextAfter;
            if (delta < 1e-7) {
                break;
            }
        }
        const needsExpansion = before + after >= 1e-6;
        if (!needsExpansion && pass === 0 && !args.syncTicks) {
            break;
        }
        if (!needsExpansion && pass > 0 && args.primaryTicksCount !== undefined) {
            break;
        }

        // Time scales truncate inverted values to milliseconds. Invert with full
        // precision first, then round outward so sub-millisecond gaps still fit.
        const currentDomain = scale.domain().map(Number);
        const inverseScale =
            axis.type === 'datetime' ? scaleLinear().domain(currentDomain) : scale.copy();
        const minEnabled = reversed ? afterEnabled : beforeEnabled;
        const maxEnabled = reversed ? beforeEnabled : afterEnabled;
        const candidate = scale.copy();
        const isValidDomain = (values: number[]) => {
            if (!values.every(Number.isFinite) || values[0] >= values[1]) {
                return false;
            }
            candidate.domain(values);
            // Finite input alone does not guarantee valid Dates or a nonzero log domain.
            return (
                candidate.domain().every((value) => Number.isFinite(Number(value))) &&
                values.every((value) => Number.isFinite(candidate(value)))
            );
        };
        let nextDomain = currentDomain.slice();
        let limited = false;
        while (before + after >= 1e-6) {
            const insetStart = lo + before;
            const insetSpan = span - before - after;
            const inset = inverseScale.range(
                range.map((value) => insetStart + ((value - lo) / span) * insetSpan),
            );
            const expanded = range.map((value) => Number(inset.invert(value)));
            if (axis.type === 'datetime') {
                expanded[0] = Math.floor(expanded[0]);
                expanded[1] = Math.ceil(expanded[1]);
            }
            if (!minEnabled) {
                expanded[0] = currentDomain[0];
            }
            if (!maxEnabled) {
                expanded[1] = currentDomain[1];
            }
            if (isValidDomain(expanded)) {
                nextDomain = expanded;
                break;
            }
            // Back off unrepresentable padding instead of breaking an otherwise valid scale.
            before /= 2;
            after /= 2;
            limited = true;
        }
        candidate.domain(nextDomain);
        if (args.primaryTicksCount !== undefined && args.primaryTicksCount >= 2) {
            const synced = getDomainSyncedToPrimaryTicks({
                scale: candidate as ChartScaleLinear,
                primaryTicksCount: args.primaryTicksCount,
                yMin: nextDomain[0],
                yMax: nextDomain[1],
            });
            if (!isValidDomain(synced)) {
                break;
            }
            scale.domain(synced);
            if (limited || exhausted) {
                break;
            }
            continue;
        }
        const expandedDomain = nextDomain.slice();
        const defaultRounding = direction === 'x' || axis.type === 'datetime';
        // Implicit bounds only need the space occupied by the geometry. Configured padding may
        // additionally align the expanded domain to ticks.
        const roundMin =
            (reversed ? afterConfigured : beforeConfigured) &&
            (axis.startOnTick ?? defaultRounding);
        const roundMax =
            (reversed ? beforeConfigured : afterConfigured) && (axis.endOnTick ?? defaultRounding);
        if (direction === 'y' && axis.type !== 'datetime') {
            // Use the same tick thinning as the rendered Y axis. A generic nice()
            // alone may choose an end tick that gets dropped on a short chart.
            const tickArgs = {
                domainValues: args.domainValues,
                axis,
                range: [range[0], range[1]] as [number, number],
                scale: candidate as ChartScaleLinear,
                series,
            };
            if (roundMin) {
                nextDomain[0] = Math.min(nextDomain[0], getDomainMinAlignedToStartTick(tickArgs));
                candidate.domain(nextDomain);
            }
            if (roundMax) {
                nextDomain[1] = Math.max(nextDomain[1], getDomainMaxAlignedToEndTick(tickArgs));
            }
        } else if (roundMin || roundMax) {
            const nice = candidate
                .nice(getTicksCountByPixelInterval({axis, axisWidth: span}) ?? 10)
                .domain()
                .map(Number);
            if (roundMin) {
                nextDomain[0] = Math.min(nextDomain[0], nice[0]);
            }
            if (roundMax) {
                nextDomain[1] = Math.max(nextDomain[1], nice[1]);
            }
        }
        if (!isValidDomain(nextDomain)) {
            scale.domain(expandedDomain);
            break;
        }
        scale.domain(nextDomain);
        if (
            limited ||
            exhausted ||
            nextDomain.every((value, index) => value === currentDomain[index])
        ) {
            break;
        }
    }
}

/** Expands free axis boundaries and reports which axes need label measurement. */
export function applyAxisPadding(
    args: PrepareAxisPaddingArgs & {
        fixedX?: boolean;
        fixedY?: boolean[];
        domainValues?: AxisDomainValue[][];
        seriesToMeasure?: PreparedSeries[];
    },
) {
    const {xAxis, yAxis, xScale, yScale, series} = args;
    const changedYAxes = new Set<PreparedYAxis>();
    if ((args.fixedX || !canFit(xAxis)) && !yAxis.some(canFit)) {
        return {xGeometryAdjusted: false, changedYAxes};
    }
    const visibleSeries = getOnlyVisibleSeries(series);
    const xSeries = visibleSeries.length ? visibleSeries : series;
    const ySeries = yAxis.map((_, index) => {
        const items = series.filter((s) => ('yAxis' in s ? s.yAxis : 0) === index);
        const visible = getOnlyVisibleSeries(items);
        return visible.length ? visible : items;
    });
    const isFixed = (items: PreparedSeries[], direction: 'x' | 'y') =>
        Boolean(getSeriesAxisRequirements(items, direction).fixedDomain);
    const fixedY = ySeries.map((items, index) => args.fixedY?.[index] || isFixed(items, 'y'));
    const fitX = !args.fixedX && canFit(xAxis) && !isFixed(xSeries, 'x');
    const fitY = yAxis.map((axis, index) => !fixedY[index] && canFit(axis));
    if (!fitX && !fitY.some(Boolean)) {
        return {xGeometryAdjusted: false, changedYAxes};
    }

    const points: AxisPaddingPoint[] = [];
    const expandableAxes = {
        x: fitX ? getExpandableEdges(xAxis) : undefined,
        y: yAxis.map((axis, index) => (fitY[index] ? getExpandableEdges(axis) : undefined)),
    };
    const measuredSeries = (args.seriesToMeasure ?? visibleSeries).filter(
        (s) => fitX || fitY['yAxis' in s ? s.yAxis : 0],
    );
    for (const [type, items] of group(measuredSeries, (s) => s.type)) {
        const contribution = getSeriesPlugin(type).measureBounds?.({
            ...args,
            series: items,
            expandableAxes,
        });
        if (contribution) {
            for (const point of contribution) {
                points.push(point);
            }
        }
    }
    // All measurements use the same original scales; axes can then expand independently.
    let xGeometryAdjusted = false;
    if (fitX) {
        const previousDomain = points.some(
            (point) => point.optional && (point.left > 0 || point.right > 0),
        )
            ? xScale.domain().map(Number)
            : undefined;
        fitAxis({axis: xAxis, direction: 'x', scale: xScale, series: xSeries, points});
        xGeometryAdjusted =
            previousDomain !== undefined &&
            xScale.domain().some((value, index) => Number(value) !== previousDomain[index]);
    }
    const primaryAxes = new Map<PreparedYAxis, PreparedYAxis>();
    for (const [primary, secondary] of clusterYAxes(yAxis)) {
        if (secondary) {
            primaryAxes.set(secondary, primary);
        }
    }
    yAxis.forEach((axis, index) => {
        const scale = yScale[index];
        if (!scale || fixedY[index]) {
            return;
        }
        const primary = primaryAxes.get(axis);
        const primaryIndex = primary ? yAxis.indexOf(primary) : -1;
        const primaryScale = yScale[primaryIndex];
        const syncWithPrimary =
            primary &&
            primaryScale &&
            axis.min === undefined &&
            axis.max === undefined &&
            shouldSyncAxisWithPrimary(axis, primary);
        const syncTicks = Boolean(syncWithPrimary && changedYAxes.has(primary));
        if (!fitY[index] && !syncTicks) {
            return;
        }
        const primaryTicksCount = syncWithPrimary
            ? getAutomaticTickValues({
                  domainValues: args.domainValues?.[primaryIndex],
                  axis: primary,
                  scale: primaryScale,
                  labelLineHeight: primary.labels.lineHeight,
                  series: ySeries[primaryIndex],
              }).length
            : undefined;
        const previousDomain = scale.domain().map(Number);
        fitAxis({
            domainValues: args.domainValues?.[index],
            axis,
            direction: 'y',
            scale,
            series: ySeries[index],
            points: points.filter((p) => p.yAxis === index),
            primaryTicksCount,
            syncTicks,
        });
        if (scale.domain().some((value, i) => Number(value) !== previousDomain[i])) {
            changedYAxes.add(axis);
        }
    });
    return {xGeometryAdjusted, changedYAxes};
}
