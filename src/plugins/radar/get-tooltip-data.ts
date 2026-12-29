import type {GetTooltipDataArgs, GetTooltipDataResult} from '~core/utils/tooltip-helpers';
import {getRadius, isInsidePath} from '~core/utils/tooltip-helpers';

import type {PreparedRadarData, RadarMarkerData, RadarTooltipChunk} from './types';

export function getTooltipData(
    args: GetTooltipDataArgs<PreparedRadarData>,
): GetTooltipDataResult<RadarTooltipChunk> {
    const {data, position, boundsWidth, boundsHeight} = args;
    const [pointerX, pointerY] = position;

    const [radarData] = data;
    if (!radarData) {
        return {chunks: []};
    }

    const radius = getRadius({center: radarData.center, pointer: position});
    // Projecting an outer vertex onto the plot can round its radius up.
    const tolerance = Math.max(boundsWidth, boundsHeight) * Number.EPSILON;
    if (radius > radarData.radius + tolerance) {
        return {chunks: []};
    }

    let closestPoint: RadarMarkerData | undefined;
    let minDistanceSquared = Infinity;
    for (const shape of radarData.shapes) {
        const hit = isInsidePath({
            path: shape.path,
            point: position,
            width: boundsWidth,
            height: boundsHeight,
            strokeWidth: shape.borderWidth,
        });
        if (!hit) continue;

        for (const point of shape.points) {
            const dx = point.position[0] - pointerX;
            const dy = point.position[1] - pointerY;
            const distanceSquared = dx * dx + dy * dy;
            // Keep the first series and category on ties, including coincident markers.
            if (distanceSquared < minDistanceSquared) {
                minDistanceSquared = distanceSquared;
                closestPoint = point;
            }
        }
    }

    if (!closestPoint) {
        return {chunks: []};
    }

    return {
        chunks: radarData.shapes.map((shape) => ({
            data: shape.points[closestPoint.index].data,
            series: shape.series,
            category: shape.series.categories[closestPoint.index],
            closest: shape.series === closestPoint.series,
            // The closest shape is one of those containing the pointer.
            distance: shape.series === closestPoint.series ? 0 : undefined,
        })),
    };
}
