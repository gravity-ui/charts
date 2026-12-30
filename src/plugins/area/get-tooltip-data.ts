import type {BandColumn} from '~core/shapes/band';
import {getBandBoundaries, getDistanceToBand} from '~core/shapes/band';
import {getDistanceToMarkers} from '~core/shapes/marker';
import type {Point} from '~core/utils/geometry';
import {getDistanceToStrokedPolyline} from '~core/utils/geometry';
import type {
    GetTooltipDataArgs,
    GetTooltipDataResult,
    XLookupPoint,
} from '~core/utils/tooltip-helpers';

import type {AreaTooltipChunk, PreparedAreaData} from './types';
import {hasPosition} from './utils';

interface AreaHitGeometry {
    columns: BandColumn[];
    /** Runs of the upper line, the only stroked boundary of the area. */
    upper: Point[][];
}

const geometryCache = new WeakMap<PreparedAreaData, AreaHitGeometry>();

function getAreaHitGeometry(item: PreparedAreaData): AreaHitGeometry {
    let geometry = geometryCache.get(item);
    if (!geometry) {
        const columns =
            item.geometry?.columns ??
            item.points.map<BandColumn>((p) =>
                hasPosition(p) && !p.hiddenInLine ? {x: p.x, y0: p.y0, y1: p.y} : null,
            );
        geometry = {columns, upper: getBandBoundaries(columns).upper};
        geometryCache.set(item, geometry);
    }
    return geometry;
}

/** Distance to the filled band, its stroked upper line (round caps and joins) and markers. */
function getDistanceToArea(item: PreparedAreaData, point: Point) {
    const {columns, upper} = getAreaHitGeometry(item);
    let distance = getDistanceToBand({point, columns});
    for (let i = 0; i < upper.length && distance > 0; i++) {
        distance = Math.min(
            distance,
            getDistanceToStrokedPolyline({
                point,
                vertices: upper[i],
                halfWidth: item.width / 2,
                linecap: 'round',
            }),
        );
    }
    return Math.min(distance, getDistanceToMarkers(item.markers, point));
}

export function getTooltipData(
    args: GetTooltipDataArgs<PreparedAreaData>,
): GetTooltipDataResult<AreaTooltipChunk> {
    const {data, position, measureDistance} = args;

    const xLookupPoints = data.reduce<XLookupPoint<AreaTooltipChunk>[]>((acc, d) => {
        const distance = measureDistance ? getDistanceToArea(d, position) : undefined;
        const selectable = d.points.some((p) => hasPosition(p) && !p.hiddenInLine);
        for (const p of d.points) {
            if (p.y === null || p.hiddenInLine) {
                continue;
            }

            acc.push({
                color: p.fill ?? p.color ?? p.series.color,
                data: p.data,
                distance,
                percentage: p.percentage,
                series: p.series,
                x: p.x,
                y0: p.y0,
                y1: p.y,
                selectable,
            });
        }
        return acc;
    }, []);

    return {xLookupPoints};
}
