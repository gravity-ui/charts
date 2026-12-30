import {group} from 'd3-array';

import type {PrepareShapeDataArgs} from '~core/series/plugin';
import {sumDecimals} from '~core/utils/math';
import {getSymbolBounds} from '~core/utils/symbol';

import {getStackLabelValue} from '../stack-labels';
import type {StackLabelAnchor} from '../stack-labels';
import {resolveStackLabelsOptions} from '../stack-labels-options';

import type {AreaSeriesData} from './public-types';
import type {AreaPluginOptions, PreparedAreaData} from './types';
import {hasPosition} from './utils';

const DEFAULT_POSITIVE_EXTENDS_UP = true;

interface Boundary {
    y: number;
}

interface StackBoundary {
    points: AreaSeriesData[];
    options: StackLabelAnchor['options'];
    x: number;
    extendsUp: boolean;
    plotIndex: number;
    prev?: Boundary;
    next?: Boundary;
    seriesEnd?: Boundary;
    marker?: Boundary;
    zeroMarker?: Boundary;
    hasPositiveBoundary?: boolean;
}

interface StackAtX {
    boundariesBySign: Map<boolean, StackBoundary>;
    allSignsPoints?: AreaSeriesData[];
}

function getOuterBoundary(stack?: StackBoundary) {
    if (!stack?.prev || !stack.next) return stack?.prev ?? stack?.next;

    const nextIsOuter = stack.extendsUp ? stack.next.y < stack.prev.y : stack.next.y > stack.prev.y;
    return nextIsOuter ? stack.next : stack.prev;
}

function createAnchor(stack: StackBoundary, boundary: Boundary, total: number): StackLabelAnchor {
    return {
        options: stack.options,
        x: stack.x,
        y: boundary.y,
        total,
        plotIndex: stack.plotIndex,
        direction: stack.extendsUp ? 'top' : 'bottom',
    };
}

function getAllSignsAnchor(
    boundariesBySign: StackAtX['boundariesBySign'],
    points: AreaSeriesData[],
) {
    const positive = boundariesBySign.get(false);
    const negative = boundariesBySign.get(true);
    const positiveBoundary = positive?.hasPositiveBoundary
        ? getOuterBoundary(positive)
        : positive?.marker;
    const negativeBoundary = getOuterBoundary(negative) ?? negative?.marker;
    const useNegative = !positiveBoundary && Boolean(negativeBoundary);
    let stack = useNegative ? negative : positive;
    let boundary = useNegative
        ? negativeBoundary
        : (positiveBoundary ?? getOuterBoundary(positive) ?? positive?.zeroMarker);
    if (!boundary) {
        stack = positive?.seriesEnd ? positive : negative;
        boundary = stack?.seriesEnd;
    }
    if (!stack || !boundary) return undefined;

    const total = getStackLabelValue({
        options: stack.options,
        points,
        axisTotal: sumDecimals(points.map((point) => Number(point.y))),
        getPoint: (point) => point,
    });
    return total === undefined ? undefined : createAnchor(stack, boundary, total);
}

export function getAreaStackLabelAnchors(
    data: PreparedAreaData[],
    args: PrepareShapeDataArgs<unknown, AreaPluginOptions>,
) {
    const stacks = new Map<string, StackAtX>();
    for (const item of data) {
        const resolved = resolveStackLabelsOptions(
            args.seriesOptions.area?.stackLabels,
            item.series,
            args.chartNumberFormat,
        );
        if (!resolved) {
            continue;
        }

        const {options, includesPoint} = resolved;
        const range = args.yScale?.[item.series.yAxis]?.range();
        const positiveExtendsUp = range
            ? range[0] > range[range.length - 1]
            : DEFAULT_POSITIVE_EXTENDS_UP;
        const plotIndex = args.yAxis?.[item.series.yAxis]?.plotIndex ?? 0;
        const markersByPoint =
            options.mode === 'allSigns' && item.markers.length
                ? group(
                      item.markers.filter(
                          ({clipped, radius, strokeWidth}) => !clipped && radius + strokeWidth > 0,
                      ),
                      (marker) => marker.data,
                  )
                : undefined;
        const {radius, borderWidth, symbol} = item.series.marker.states.normal;
        const markerBounds = markersByPoint?.size
            ? getSymbolBounds({
                  radius: radius + borderWidth,
                  strokeWidth: borderWidth,
                  symbolType: symbol,
              })
            : undefined;
        const plot = args.split?.plots[plotIndex];
        const top = plot?.top ?? 0;
        const bottom = top + (plot?.height ?? args.boundsHeight);
        const rawPoints = new Set(item.series.data);
        // A step may have two points at the same X, one for each adjoining section.
        const pointsByX = Array.from(group(item.points, (point) => point.x).values());
        pointsByX.forEach((points, index) => {
            const point = points[0];
            const value = point.data.y;
            if (
                !rawPoints.has(point.data) ||
                !includesPoint(point.data) ||
                typeof value !== 'number' ||
                !Number.isFinite(value)
            ) {
                return;
            }
            const negative = value < 0;
            const key = JSON.stringify([item.series.yAxis, item.series.stackId, point.x]);
            let stackAtX = stacks.get(key);
            if (!stackAtX) {
                stackAtX = {
                    boundariesBySign: new Map(),
                    allSignsPoints: options.mode === 'allSigns' ? [] : undefined,
                };
                stacks.set(key, stackAtX);
            }
            const {boundariesBySign, allSignsPoints} = stackAtX;
            let stack = boundariesBySign.get(negative);
            if (!stack) {
                stack = {
                    points: [],
                    options,
                    x: point.x,
                    extendsUp: negative ? !positiveExtendsUp : positiveExtendsUp,
                    plotIndex,
                };
                boundariesBySign.set(negative, stack);
            }
            const contributingPoints = allSignsPoints ?? stack.points;
            contributingPoints.push(point.data);

            const pickOuterY = stack.extendsUp ? Math.min : Math.max;
            const markers = markersByPoint?.get(point.data);
            if (markers && markerBounds) {
                const markerKey = value === 0 ? 'zeroMarker' : 'marker';
                for (const marker of markers) {
                    const edgeY = stack.extendsUp
                        ? Math.max(top, marker.cy - markerBounds.top)
                        : Math.min(bottom, marker.cy + markerBounds.bottom);
                    stack[markerKey] = {y: pickOuterY(stack[markerKey]?.y ?? edgeY, edgeY)};
                }
            }

            for (const side of ['prev', 'next'] as const) {
                const neighborPoints = pointsByX[index + (side === 'prev' ? -1 : 1)];
                const neighbor = neighborPoints?.[side === 'prev' ? neighborPoints.length - 1 : 0];
                const boundaryPoint = side === 'prev' ? point : points[points.length - 1];
                if (!hasPosition(boundaryPoint)) continue;

                if (allSignsPoints && !neighbor) {
                    stack.seriesEnd = {
                        y: pickOuterY(stack.seriesEnd?.y ?? boundaryPoint.y, boundaryPoint.y),
                    };
                    continue;
                }
                // Skip gaps, but keep clipped boundaries so label layout can hide their totals.
                if (allSignsPoints && neighbor?.y === null) continue;
                // Explicit nulls open a gap; synthetic missing points are zero-height sections.
                if (neighbor?.data.y === null && item.series.nullMode !== 'zero') continue;
                if (allSignsPoints && value > 0) stack.hasPositiveBoundary = true;
                const boundary = stack[side];
                if (boundary) {
                    boundary.y = pickOuterY(boundary.y, boundaryPoint.y);
                } else {
                    stack[side] = {y: boundaryPoint.y};
                }
            }
        });
    }

    const anchors: StackLabelAnchor[] = [];
    for (const {boundariesBySign, allSignsPoints} of stacks.values()) {
        if (allSignsPoints) {
            const anchor = getAllSignsAnchor(boundariesBySign, allSignsPoints);
            if (anchor) anchors.push(anchor);
            continue;
        }

        for (const stack of boundariesBySign.values()) {
            const boundary = getOuterBoundary(stack);
            if (!boundary) continue;

            const total = getStackLabelValue({
                options: stack.options,
                points: stack.points,
                axisTotal: sumDecimals(stack.points.map((point) => Number(point.y))),
                hasSeparateNegativeGroup: boundariesBySign.has(true),
                getPoint: (point) => point,
            });
            if (total === undefined) continue;

            anchors.push(createAnchor(stack, boundary, total));
        }
    }
    return anchors;
}
