import {bisector, greatest, least, sort} from 'd3-array';

import {getRectDistance} from '~core/utils/geometry';
import type {
    GetTooltipDataArgs,
    GetTooltipDataResult,
    TooltipCandidate,
} from '~core/utils/tooltip-helpers';
import {isPointTooltipEnabled} from '~core/utils/tooltip-helpers';

import type {BarYTooltipChunk, PreparedBarYData} from './types';
import {getBarYRect} from './utils';

function getSegmentAtX(row: readonly PreparedBarYData[], pointerX: number) {
    let fillHit: PreparedBarYData | undefined;
    // The renderer paints all borders above the fills, in the order of the row.
    for (let i = row.length - 1; i >= 0; i--) {
        const point = row[i];
        const {x, width} = point.borderWidth ? getBarYRect(point) : point;
        if (pointerX > x && pointerX < x + width) {
            if (pointerX < x + point.borderWidth || pointerX > x + width - point.borderWidth) {
                return point;
            }
            fillHit ??= point;
        }
    }
    return fillHit;
}

export function getTooltipData(
    args: GetTooltipDataArgs<PreparedBarYData>,
): GetTooltipDataResult<BarYTooltipChunk> {
    const {data, position, measureDistance} = args;
    const [pointerX, pointerY] = position;

    const visibleData = data.filter((p) => isPointTooltipEnabled({data: p.data, series: p.series}));

    const sorted = sort(visibleData, (p) => p.y + p.height / 2);
    const closestYIndex = bisector<PreparedBarYData, number>((p) => p.y + p.height / 2).center(
        sorted,
        pointerY,
    );

    const closestYPoint = sorted[closestYIndex];

    if (!closestYPoint) {
        return {chunks: []};
    }

    const selectedPoints = visibleData.filter((p) => p.data.y === closestYPoint.data.y);

    const hasOverlays = selectedPoints.some((p) => p.series.grouping === false);
    let closestPoint: PreparedBarYData | undefined;
    if (hasOverlays) {
        let closestDistance = Infinity;
        // selectedPoints retains paint order, so the later bar wins overlapping hits.
        for (const point of selectedPoints) {
            const distance = getRectDistance(getBarYRect(point), pointerX, pointerY);
            if (distance <= closestDistance) {
                closestPoint = point;
                closestDistance = distance;
            }
        }
    } else {
        const row = selectedPoints.filter((p) => p.y === closestYPoint.y);
        closestPoint = getSegmentAtX(row, pointerX);
        if (!closestPoint) {
            const leftmost = least(row, (p) => p.x);
            const rightmost = greatest(row, (p) => p.x + p.width);
            if (leftmost && pointerX < leftmost.x) {
                closestPoint = leftmost;
            } else if (rightmost && pointerX > rightmost.x + rightmost.width) {
                closestPoint = rightmost;
            }
        }
    }

    return {
        chunks: selectedPoints.map<TooltipCandidate<BarYTooltipChunk>>((p) => {
            const closest = p === closestPoint;
            return {
                data: p.data,
                percentage: p.percentage,
                series: p.series,
                closest,
                distance:
                    closest && measureDistance
                        ? getRectDistance(getBarYRect(p), pointerX, pointerY)
                        : undefined,
            };
        }),
    };
}
