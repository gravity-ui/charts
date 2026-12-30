import {bisector, sort} from 'd3-array';
import get from 'es-toolkit/compat/get';

import type {ChartSeriesData, MeaningfulAny, TooltipDataChunk} from '../../types';
import type {PreparedSeries} from '../series/types';

import {groupBy} from './array';

export interface ShapePoint<TData = ChartSeriesData, TSeries = PreparedSeries> {
    x: number;
    y0: number;
    y1: number;
    color?: string;
    percentage?: number;
    data: TData;
    series: TSeries;
    subTotal?: number;
    sourceX?: number;
    /**
     * Pixel distance from the pointer to the drawn shape of the series this point belongs to;
     * `0` when the pointer is inside it, `undefined` when it was not measured.
     */
    distance?: number;
    /**
     * Distance to this point's contour and its paint order. A topmost direct hit
     * selects its X column even when the shape extends into a neighboring column.
     */
    hitTest?: {distance: number; priority: number};
    /**
     * `false` when nothing of the point's series is drawn. Such a point only adds a row to
     * a column chosen by another series: it never chooses the column or becomes active.
     */
    selectable?: boolean;
}

/**
 * Tooltip chunk produced by a series plugin, together with the pixel distance from the
 * pointer to the drawn shape of the chunk: `0` when the pointer is inside the shape,
 * `undefined` when it was not measured. Only the `closest` chunk needs a distance. It is used
 * to pick a single active chunk across series types and is stripped before the chunks reach
 * public callbacks.
 */
export type TooltipCandidate<TChunk extends {data: unknown} = TooltipDataChunk> = TChunk & {
    distance?: number;
    closest?: boolean;
    selectable?: boolean;
    /** Resolves this row at another series' X without changing the active point. */
    getChunkAtX?: (matches: (data: TChunk['data']) => boolean) => TChunk | undefined;
};

export interface GetTooltipDataArgs<TShapeData = unknown> {
    data: readonly TShapeData[];
    position: [number, number];
    boundsWidth: number;
    boundsHeight: number;
    /**
     * `false` when no other series type competes for the pointer, so `distance` is not
     * compared and the plugin must skip measuring it.
     */
    measureDistance: boolean;
}

export type XLookupPoint<TChunk extends {data: unknown; series: object}> = ShapePoint<
    TChunk['data'],
    TChunk['series']
> &
    TChunk;

/** A plugin selects chunks itself, or delegates X-column selection to core. */
export type GetTooltipDataResult<
    TChunk extends {data: unknown; series: object} = TooltipDataChunk,
> =
    | {chunks: TooltipCandidate<TChunk>[]; xLookupPoints?: never}
    | {
          chunks?: never;
          xLookupPoints: XLookupPoint<TChunk>[];
      };

export type GetTooltipDataFn<
    TShapeData = MeaningfulAny,
    TChunk extends {data: unknown; series: object} = TooltipDataChunk,
> = (args: GetTooltipDataArgs<TShapeData>) => GetTooltipDataResult<TChunk>;

export function getClosestYIndex(items: Pick<ShapePoint, 'y0' | 'y1'>[], y: number) {
    let closestYIndex = -1;
    if (y < items[0]?.y0) {
        closestYIndex = 0;
    } else if (y > items[items.length - 1]?.y1) {
        closestYIndex = items.length - 1;
    } else {
        closestYIndex = items.findIndex((p) => y > p.y0 && y < p.y1);
        if (closestYIndex === -1) {
            const sortedY = sort(
                items.map((p, index) => ({index, y: p.y1 + (p.y0 - p.y1) / 2})),
                (p) => p.y,
            );
            const sortedYIndex = bisector<{y: number}, number>((p) => p.y).center(sortedY, y);
            closestYIndex = sortedY[sortedYIndex]?.index ?? -1;
        }
    }

    return closestYIndex;
}

/** Index of the render layer of each series by series id; a higher index is drawn above. */
export type LayerIndexes = Map<string, number>;

export function getSeriesLayer(layerIndexes: LayerIndexes | undefined, series: object) {
    return layerIndexes?.get(get(series, 'id', '')) ?? -1;
}

/**
 * Picks the active point among the candidates of one X column. When the distances to the
 * drawn shapes are measured, the nearest shape wins, then the series drawn in the upper
 * layer; the remaining ties and unmeasured candidates are resolved by the Y rule of
 * `getClosestYIndex`.
 */
function pickClosestPoint<TPoint extends ShapePoint<unknown, object>>(
    points: TPoint[],
    y: number,
    layerIndexes?: LayerIndexes,
) {
    let candidates = points;
    const measured = points.filter((p) => p.distance !== undefined);
    if (measured.length > 0) {
        const min = Math.min(...measured.map((p) => p.distance as number));
        candidates = measured.filter((p) => p.distance === min);
        if (candidates.length > 1 && layerIndexes) {
            const layers = candidates.map((p) => getSeriesLayer(layerIndexes, p.series));
            const top = Math.max(...layers);
            candidates = candidates.filter((_p, index) => layers[index] === top);
        }
    }
    const sorted = sort(candidates, (p) => p.y0);
    const index = getClosestYIndex(sorted, y);
    return sorted[index === -1 ? 0 : index];
}

/**
 * The nearest shape wins, with ties going to the upper layer. Within that layer,
 * keep the last painted hit-tested shape and resolve any remaining ties by Y.
 * Points without a hit test use the measured distance of their series or the
 * distance to the point itself.
 */
function getClosestHitTestPoint<TPoint extends ShapePoint<unknown, object>>(
    points: TPoint[],
    x: number,
    y: number,
    layerIndexes?: LayerIndexes,
) {
    let topLayer = -1;
    let shapeWinner: TPoint | undefined;
    let candidates: TPoint[] = [];
    let closestDistance = Infinity;
    for (const point of points) {
        const distance =
            point.hitTest?.distance ??
            point.distance ??
            Math.hypot(
                (point.sourceX ?? point.x) - x,
                Math.max(Math.min(point.y0, point.y1) - y, y - Math.max(point.y0, point.y1), 0),
            );
        const layer = getSeriesLayer(layerIndexes, point.series);
        if (distance < closestDistance || (distance === closestDistance && layer > topLayer)) {
            topLayer = layer;
            candidates = [];
            shapeWinner = undefined;
            closestDistance = distance;
        }
        if (distance !== closestDistance || layer !== topLayer) {
            continue;
        }
        if (point.hitTest) {
            if (point.hitTest.priority > (shapeWinner?.hitTest?.priority ?? -Infinity)) {
                shapeWinner = point;
            }
        } else {
            candidates.push(point);
        }
    }
    if (shapeWinner) {
        if (!candidates.length) {
            return shapeWinner;
        }
        candidates.push(shapeWinner);
    }
    // Y only decides between a bar and a line point when layer indexes are
    // omitted, since different series types render in separate layers.
    const sorted = sort(candidates, (point) => point.y0);
    return sorted[getClosestYIndex(sorted, y)] ?? points[0];
}

/**
 * Points that can be chosen as active: a point without a position on the axis (for example,
 * zero on a logarithmic scale) is not drawn, so it is eligible only when no point is. Points
 * of a series with nothing drawn come last.
 */
function getSelectablePoints<TPoint extends ShapePoint<unknown, object>>(points: TPoint[]) {
    const positioned = points.filter((p) => Number.isFinite(p.y0) && Number.isFinite(p.y1));
    if (positioned.length > 0) {
        return positioned;
    }
    const selectable = points.filter((p) => p.selectable !== false);
    return selectable.length > 0 ? selectable : points;
}

/** Picks the row of one series among its points in the same X column. */
export function getClosestSeriesPoint<TPoint extends ShapePoint<unknown, object>>(
    x: number,
    y: number,
    points: TPoint[],
): TPoint {
    const items = getSelectablePoints(points);
    if (items.some((point) => point.hitTest)) {
        return getClosestHitTestPoint(items, x, y);
    }
    const sortedByY = sort(items, (p) => p.y0);
    const index = getClosestYIndex(sortedByY, y);
    return sortedByY[index === -1 ? 0 : index];
}

function getClosestColumnX<TPoint extends ShapePoint<unknown, object>>(
    x: number,
    y: number,
    points: TPoint[],
    layerIndexes?: LayerIndexes,
): number | undefined {
    let nearestX: number | undefined;
    let nearestDistance = Infinity;
    const hits: TPoint[] = [];
    for (const point of points) {
        if (point.selectable === false) {
            continue;
        }
        const distance = Math.abs(point.x - x);
        // Match bisector.center: at the midpoint prefer the larger X.
        if (
            distance < nearestDistance ||
            (distance === nearestDistance && point.x > (nearestX ?? -Infinity))
        ) {
            nearestX = point.x;
            nearestDistance = distance;
        }
        if (point.hitTest?.distance === 0) {
            hits.push(point);
        }
    }

    if (hits.length) {
        const hit = getClosestHitTestPoint(hits, x, y, layerIndexes);
        const layer = getSeriesLayer(layerIndexes, hit.series);
        // A continuous shape reports the same distance for all its samples. A hit
        // underneath it must not move the lookup away from the pointer's X.
        const covered = points.some(
            (point) =>
                !point.hitTest &&
                point.distance === 0 &&
                getSeriesLayer(layerIndexes, point.series) > layer,
        );
        if (!covered) {
            return hit.x;
        }
    }
    return nearestX;
}

export function getClosestPointsByXValue<TPoint extends ShapePoint<unknown, object>>(
    x: number,
    y: number,
    points: TPoint[],
    layerIndexes?: LayerIndexes,
): Array<TPoint & {closest: boolean}> {
    const columnX = getClosestColumnX(x, y, points, layerIndexes);
    if (columnX === undefined) {
        return [];
    }

    const closestX = Math.round(columnX);
    const filtered = points.filter((p) => Math.round(p.x) === closestX);

    if (filtered.length === 1) {
        return [{...filtered[0], closest: true}];
    }

    const groupedBySeries = Object.values(groupBy(filtered, (p) => get(p.series, 'id'))).map(
        (seriesPoints) => getClosestSeriesPoint(x, y, seriesPoints),
    );

    const closestPoints = sort(groupedBySeries, (p) => p.y0);
    const selectablePoints = getSelectablePoints(closestPoints);

    if (selectablePoints.some((p) => p.hitTest)) {
        const winner = getClosestHitTestPoint(selectablePoints, x, y, layerIndexes);
        return closestPoints.map((point) => ({...point, closest: point === winner}));
    }

    const pointsWithSourceX = selectablePoints.filter((p) => p.sourceX !== undefined);
    const uniqueSourceX = new Set(pointsWithSourceX.map((p) => p.sourceX));

    if (pointsWithSourceX.length > 1 && uniqueSourceX.size > 1) {
        const sortedBySourceX = sort(pointsWithSourceX, (p) => p.sourceX ?? 0);
        const closestSourceXIdx = bisector<TPoint, number>((p) => p.sourceX ?? 0).center(
            sortedBySourceX,
            x,
        );
        const closestSourceX = sortedBySourceX[closestSourceXIdx]?.sourceX;

        const candidates = selectablePoints.filter(
            (p) => p.sourceX === undefined || p.sourceX === closestSourceX,
        );
        const winner = pickClosestPoint(candidates, y, layerIndexes);

        return closestPoints.map((p) => ({
            ...p,
            closest: p === winner,
        }));
    }

    const winner = pickClosestPoint(selectablePoints, y, layerIndexes);
    return closestPoints.map((p) => ({
        ...p,
        closest: p === winner,
    }));
}

/**
 * Resolves tooltip visibility from the point, its group, and its series, in that order.
 * Defaults to `true` when unset.
 */
export function isPointTooltipEnabled<TData extends object>(args: {
    data?: (TData & {tooltip?: {enabled?: boolean}}) | null;
    series?: {tooltip?: {enabled?: boolean}} | null;
    groupEnabled?: boolean;
}): boolean {
    const pointEnabled = args.data?.tooltip?.enabled;
    if (pointEnabled !== undefined) {
        return pointEnabled;
    }
    return args.groupEnabled ?? args.series?.tooltip?.enabled ?? true;
}

export function isInsidePath(args: {
    path: string;
    point: [number, number];
    width: number;
    height: number;
    strokeWidth: number;
}) {
    const {path, point, width, height, strokeWidth} = args;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (ctx) {
        ctx.lineWidth = strokeWidth;
        const path2D = new Path2D(path);
        ctx.stroke(path2D);
        return ctx.isPointInPath(path2D, ...point) || ctx.isPointInStroke(path2D, ...point);
    }

    return null;
}

let hitTestContext: CanvasRenderingContext2D | null | undefined;

/**
 * Whether the point lies inside the fill of the SVG path. Falls back to `true` where the
 * canvas is unavailable (for example, in jsdom).
 */
export function isPointInFill(path: string, point: [number, number]) {
    if (hitTestContext === undefined) {
        hitTestContext =
            typeof document === 'undefined'
                ? null
                : document.createElement('canvas').getContext('2d');
    }
    if (!hitTestContext) {
        return true;
    }
    return hitTestContext.isPointInPath(new Path2D(path), point[0], point[1]);
}

export function getRadius(args: {pointer: [number, number]; center: [number, number]}) {
    const {pointer, center} = args;
    const x = pointer[0] - center[0];
    const y = pointer[1] - center[1];
    return Math.sqrt(x * x + y * y);
}
