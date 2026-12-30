import type {GetTooltipDataArgs, GetTooltipDataResult} from '~core/utils/tooltip-helpers';
import {getRadius, isInsidePath, isPointTooltipEnabled} from '~core/utils/tooltip-helpers';

import type {PreparedRadarData, RadarMarkerData, RadarTooltipChunk} from './types';

function getClosestRadarPoint(
    radar: PreparedRadarData,
    args: GetTooltipDataArgs<PreparedRadarData>,
) {
    const {position, boundsWidth, boundsHeight} = args;
    // Both distances accumulate rounding from angle, projection and pixel subtraction.
    const tolerance = 4 * Number.EPSILON * Math.max(boundsWidth, boundsHeight);
    if (getRadius({center: radar.center, pointer: position}) > radar.radius + tolerance) {
        return undefined;
    }

    let closestPoint: RadarMarkerData | undefined;
    let minDistance = Infinity;
    for (const shape of radar.shapes) {
        const hit = isInsidePath({
            path: shape.path,
            point: position,
            width: boundsWidth,
            height: boundsHeight,
            strokeWidth: shape.borderWidth,
        });
        if (!hit) continue;

        for (const point of shape.points) {
            if (!isPointTooltipEnabled(point)) continue;

            const distance = getRadius({center: point.position, pointer: position});
            // Keep series and category order on ties.
            if (distance < minDistance - tolerance) {
                minDistance = distance;
                closestPoint = point;
            }
        }
    }
    return closestPoint;
}

export function getTooltipData(
    args: GetTooltipDataArgs<PreparedRadarData>,
): GetTooltipDataResult<RadarTooltipChunk> {
    const [radar] = args.data;
    if (!radar) {
        return {chunks: []};
    }

    const point = getClosestRadarPoint(radar, args);
    if (!point) {
        return {chunks: []};
    }

    return {
        chunks: radar.shapes.map((shape) => {
            const closest = shape.series === point.series;
            return {
                data: shape.points[point.index].data,
                series: shape.series,
                category: shape.series.categories[point.index],
                closest,
                distance: closest ? 0 : undefined,
            };
        }),
    };
}
