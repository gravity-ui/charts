import {getRectBorderPath, getRectPath} from '~core/shapes/utils';

import type {PreparedBarYData} from './types';

function getCornerRadii(d: PreparedBarYData, radius = d.borderRadius) {
    return d.roundedSide === 'left' ? [radius, 0, 0, radius] : [0, radius, radius, 0];
}

export function getBarYRect(d: PreparedBarYData) {
    const radius = d.borderRadius;
    const halfBorder = d.borderWidth / 2;
    const outerRadius = radius ? radius + halfBorder : 0;
    return {
        x: d.x - halfBorder,
        y: d.y - halfBorder,
        width: d.width + d.borderWidth,
        height: d.height + d.borderWidth,
        borderRadius: getCornerRadii(d, outerRadius),
    };
}

export function getBarYFillRect(d: PreparedBarYData) {
    // Inset the fill to match the inner edge of the border.
    const halfBorder = d.borderWidth / 2;
    return {
        x: d.x + halfBorder,
        y: d.y + halfBorder,
        width: d.width - d.borderWidth,
        height: d.height - d.borderWidth,
        borderRadius: getCornerRadii(d, Math.max(d.borderRadius - halfBorder, 0)),
    };
}

export function getAdjustedRectPath(d: PreparedBarYData) {
    return getRectPath(getBarYFillRect(d)).toString();
}

export function getAdjustedRectBorderPath(d: PreparedBarYData) {
    return getRectBorderPath({
        x: d.x,
        y: d.y,
        width: d.width,
        height: d.height,
        borderWidth: d.borderWidth,
        borderRadius: getCornerRadii(d),
    });
}
