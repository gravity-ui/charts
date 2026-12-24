import {bisector, greatest, least, sort} from 'd3-array';

import {getRectDistance} from '~core/utils/geometry';
import type {
    GetTooltipDataArgs,
    GetTooltipDataResult,
    TooltipCandidate,
} from '~core/utils/tooltip-helpers';
import {isPointTooltipEnabled} from '~core/utils/tooltip-helpers';

import type {BarYTooltipChunk, PreparedBarYData} from './types';
import {getBarYFillRect, getBarYRect} from './utils';

function getRowSegment(row: readonly PreparedBarYData[], [x, y]: [number, number]) {
    const candidates = row.filter((point) => {
        const halfBorder = point.borderWidth / 2;
        return x > point.x - halfBorder && x < point.x + point.width + halfBorder;
    });
    if (!candidates.length) return undefined;
    if (candidates.length === 1) return candidates[0];

    let fillHit: PreparedBarYData | undefined;
    // The renderer paints all borders above the fills, in the order of the row.
    for (let i = candidates.length - 1; i >= 0; i--) {
        const point = candidates[i];
        if (getRectDistance(getBarYRect(point), x, y) > 0) continue;

        if (point.borderWidth) {
            const fill = getBarYFillRect(point);
            if (fill.width <= 0 || fill.height <= 0 || getRectDistance(fill, x, y) > 0) {
                return point;
            }
        }
        fillHit ??= point;
    }
    return fillHit ?? candidates[candidates.length - 1];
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
        closestPoint = getRowSegment(row, position);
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
