import type {ChartSeriesData} from '~core/types';
import {getDistanceToSymbol} from '~core/utils/symbol';
import type {
    GetTooltipDataArgs,
    GetTooltipDataResult,
    TooltipCandidate,
} from '~core/utils/tooltip-helpers';
import {isPointTooltipEnabled} from '~core/utils/tooltip-helpers';

import type {PreparedScatterData, ScatterTooltipChunk} from './types';

/** Distance to the painted marker, drawn by `setMarker` with `radius + borderWidth` and stroked. */
function getDistanceToMarker(marker: PreparedScatterData, point: [number, number]) {
    const {x, y, data, series} = marker.point;
    const {symbol, radius, borderWidth} = series.marker.states.normal;
    return getDistanceToSymbol({
        point,
        center: [x, y],
        symbolType: symbol,
        radius: (data.radius ?? radius) + borderWidth,
        strokeWidth: borderWidth,
    });
}

function getClosestMarker(
    args: GetTooltipDataArgs<PreparedScatterData>,
    column?: {seriesId: string; matches: (data: ChartSeriesData) => boolean},
): TooltipCandidate<ScatterTooltipChunk> | undefined {
    const {data, position} = args;
    const [pointerX, pointerY] = position;

    // The nearest marker contour; among equally distant markers the one with the nearest
    // center wins, so markers of the same size are still picked by their centers. The contours
    // are measured regardless of `measureDistance`: the plugin needs them to pick its own
    // candidate (a large marker containing the pointer beats a nearer center), and the linear
    // scan is cheaper than the Delaunay triangulation it replaced.
    let closestPoint: PreparedScatterData | undefined;
    let distance = Infinity;
    let centerDistance = Infinity;
    for (const marker of data) {
        if (marker.clipped) {
            continue;
        }
        if (
            column &&
            (marker.point.series.id !== column.seriesId ||
                !column.matches(marker.point.data) ||
                !isPointTooltipEnabled(marker.point))
        ) {
            continue;
        }
        const markerDistance = getDistanceToMarker(marker, position);
        if (markerDistance > distance) {
            continue;
        }
        const markerCenterDistance = Math.hypot(
            pointerX - marker.point.x,
            pointerY - marker.point.y,
        );
        if (markerDistance < distance || markerCenterDistance < centerDistance) {
            closestPoint = marker;
            distance = markerDistance;
            centerDistance = markerCenterDistance;
        }
    }

    if (!closestPoint) {
        return undefined;
    }
    const {point} = closestPoint;
    return {
        data: point.data,
        color: point.color,
        displayPosition: [point.x, point.y],
        series: point.series,
        closest: true,
        distance: args.measureDistance ? distance : undefined,
    };
}

export function getTooltipData(
    args: GetTooltipDataArgs<PreparedScatterData>,
): GetTooltipDataResult<ScatterTooltipChunk> {
    const chunk = getClosestMarker(args);
    if (!chunk) {
        return {chunks: []};
    }
    if (args.measureDistance) {
        chunk.getChunkAtX = (matches) =>
            getClosestMarker(args, {seriesId: chunk.series.id, matches});
    }
    return {chunks: [chunk]};
}
