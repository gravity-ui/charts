import get from 'es-toolkit/compat/get';

import type {
    ChartInteractionItem,
    ChartSeriesData,
    ChartXAxis,
    TooltipDataChunk,
} from '~core/types';

import {findSeriesPlugin, getSeriesPlugin} from '../series/seriesRegistry';
import type {SeriesRegistry} from '../series/seriesRegistry';
import type {ShapesBySeriesType} from '../shapes/types';
import {getTooltipHeader} from '../tooltip/header';
import {getTooltipAxisValue} from '../tooltip/utils';

import {groupBy} from './array';
import {toPublicInteractionItem} from './chart-interaction';
import {getNearestItem} from './nearest-point';
import type {GetTooltipDataResult, LayerIndexes, TooltipCandidate} from './tooltip-helpers';
import {
    getClosestPointsByXValue,
    getClosestSeriesPoint,
    getSeriesLayer,
    isPointTooltipEnabled,
} from './tooltip-helpers';

type LookupPoint = NonNullable<GetTooltipDataResult['xLookupPoints']>[number];

function getSeriesId(point: {series: object}): string {
    return get(point.series, 'id', '');
}

interface GetClosestPointsArgs {
    registry: SeriesRegistry;
    position: [number, number];
    shapesBySeriesType: ShapesBySeriesType;
    xAxis?: ChartXAxis | null;
    boundsHeight: number;
    boundsWidth: number;
    /** Render layer of each series; without it the ties are resolved by the first candidate. */
    layerIndexes?: LayerIndexes;
}

interface Contender {
    chunk: TooltipCandidate;
    /** Distance to the drawn shape; `Infinity` when the plugin did not measure it. */
    distance: number;
    layer: number;
}

function getContender(
    chunk: TooltipCandidate,
    distance: number | undefined,
    layerIndexes: LayerIndexes,
): Contender {
    return {
        chunk,
        distance: distance ?? Infinity,
        layer: getSeriesLayer(layerIndexes, chunk.series),
    };
}

function isCloser(contender: Contender, other: Contender) {
    return (
        contender.distance < other.distance ||
        (contender.distance === other.distance && contender.layer > other.layer)
    );
}

/**
 * Match axis values, since distinct samples may share a rounded pixel. Keep
 * the nearest row for a series without an enabled point at the header's X.
 */
function alignTooltipRows(
    chunks: TooltipCandidate[],
    pointsBySeries: Record<string, LookupPoint[]> | undefined,
    {xAxis, position, registry}: GetClosestPointsArgs,
) {
    const selected = getTooltipHeader(chunks, registry);
    if (selected?.header.axis !== 'x') {
        return;
    }
    const headerX = selected.header.getValue({item: selected.item, xAxis});
    if (headerX === null || headerX === undefined) {
        return;
    }
    const matchesX = (series: TooltipDataChunk['series']) => {
        const header = getSeriesPlugin(series.type, registry).tooltip?.header;
        if (header?.axis === 'x') {
            return (data: ChartSeriesData) =>
                header.getValue({item: {series, data}, xAxis}) === headerX;
        }
        return (data: ChartSeriesData) => getTooltipAxisValue(data, 'x', xAxis) === headerX;
    };

    const indexes = pointsBySeries && new Map<string, number>();
    chunks.forEach((chunk, index) => {
        indexes?.set(getSeriesId(chunk), index);
        if (!chunk.getChunkAtX || chunk.closest) return;
        const matches = matchesX(chunk.series);
        if (matches(chunk.data)) return;
        const match = chunk.getChunkAtX(matches);
        if (match) {
            chunks[index] = {...match, closest: false};
        }
    });

    if (!indexes) return;
    // A different column can also contain series missing at the pointer's X.
    for (const [id, points] of Object.entries(pointsBySeries)) {
        const index = indexes.get(id);
        const current = index === undefined ? undefined : chunks[index];
        if (current?.closest) continue;
        const matches = matchesX(points[0].series);
        if (current && matches(current.data)) continue;
        const atX = points.filter((point) => matches(point.data));
        if (atX.length) {
            const match = getClosestSeriesPoint(...position, atX);
            chunks[index ?? chunks.length] = {...match, closest: false};
        }
    }
}

/**
 * Keeps a single active chunk: every series type marks its own closest chunk, so the one
 * whose shape is nearest to the pointer wins. An unmeasured distance loses to any measured
 * one. On equal distance the series drawn in the upper layer wins, then the first one.
 */
function resolveClosest(candidates: TooltipCandidate[], contenders: Contender[]) {
    let winner: Contender | undefined;
    for (const contender of contenders) {
        if (!winner || isCloser(contender, winner)) {
            winner = contender;
        }
    }

    return candidates.map((candidate) =>
        candidate.closest && candidate !== winner?.chunk
            ? {...candidate, closest: false}
            : candidate,
    );
}

export function getClosestPoints(args: GetClosestPointsArgs): TooltipDataChunk[] {
    const {
        position,
        shapesBySeriesType,
        boundsHeight,
        boundsWidth,
        layerIndexes = new Map(),
    } = args;
    const [pointerX, pointerY] = position;

    const result: TooltipCandidate[] = [];
    const contenders: Contender[] = [];
    const xLookupPoints: LookupPoint[] = [];
    const groups = [...shapesBySeriesType].flatMap(([type, data]) => {
        const tooltip = findSeriesPlugin(type, args.registry)?.tooltip;
        return tooltip ? [{tooltip, data}] : [];
    });
    // With a single series type there is nothing to arbitrate between.
    const measureDistance = groups.length > 1;

    for (const {tooltip, data} of groups) {
        const {chunks = [], xLookupPoints: seriesXLookupPoints} = tooltip.prepareData({
            data,
            position,
            boundsWidth,
            boundsHeight,
            measureDistance,
        });

        for (const chunk of chunks) {
            if (!isPointTooltipEnabled<TooltipDataChunk['data']>(chunk)) {
                continue;
            }
            result.push(chunk);
            if (chunk.closest) {
                contenders.push(getContender(chunk, chunk.distance, layerIndexes));
            }
        }
        if (seriesXLookupPoints) {
            for (const p of seriesXLookupPoints) {
                if (isPointTooltipEnabled<TooltipDataChunk['data']>(p)) {
                    xLookupPoints.push(p);
                }
            }
        }
    }

    const pointsBySeries =
        measureDistance && xLookupPoints.length ? groupBy(xLookupPoints, getSeriesId) : undefined;
    if (xLookupPoints.length) {
        // The lookup picks the point of the nearest shape in the X column (see
        // `getClosestPointsByXValue`), so it competes with the distance of its own series.
        const chunks = getClosestPointsByXValue(pointerX, pointerY, xLookupPoints, layerIndexes);
        let winner = chunks.find((chunk) => chunk.closest);
        let contender = winner ? getContender(winner, winner.distance, layerIndexes) : undefined;

        if (pointsBySeries) {
            // A series missing from this column can still have the closest shape.
            const columnSeries = new Set(chunks.map(getSeriesId));
            for (const [id, points] of Object.entries(pointsBySeries)) {
                if (columnSeries.has(id)) {
                    continue;
                }
                const own = getClosestPointsByXValue(pointerX, pointerY, points).find(
                    (p) => p.closest,
                );
                if (own?.distance === undefined) {
                    continue;
                }
                const candidate = getContender(own, own.distance, layerIndexes);
                if (!contender || isCloser(candidate, contender)) {
                    winner = own;
                    contender = candidate;
                }
            }
        }

        // The lookup returns fresh copies. Keep the contender's object identity.
        for (const chunk of chunks) {
            chunk.closest = chunk === winner;
            result.push(chunk);
        }
        if (winner && !chunks.includes(winner)) {
            result.push(winner);
        }
        if (contender) {
            contenders.push(contender);
        }
    }

    const chunks = resolveClosest(result, contenders);
    if (measureDistance && chunks.length > 0) {
        alignTooltipRows(chunks, pointsBySeries, args);
    }
    return chunks.map(
        ({distance: _distance, getChunkAtX: _getChunkAtX, selectable: _selectable, ...chunk}) =>
            chunk,
    );
}

interface GetChartClosestArgs extends GetClosestPointsArgs {
    mode: 'chart' | 'tooltip';
    seriesOrder: string[];
}

export function getChartClosest(args: GetChartClosestArgs): ChartInteractionItem | null {
    if (args.mode === 'chart') {
        const candidates = [...args.shapesBySeriesType].flatMap(([type, data]) => {
            const interaction = findSeriesPlugin(type, args.registry)?.interaction;
            return (
                interaction?.prepareNearestData({
                    data,
                    position: args.position,
                    boundsWidth: args.boundsWidth,
                    boundsHeight: args.boundsHeight,
                }) ?? []
            );
        });
        const nearest = getNearestItem(args.position, candidates, args.seriesOrder);
        return nearest ? toPublicInteractionItem(nearest) : null;
    }
    // Use the same candidate selection and eligibility as the tooltip in this mode.
    const selected = getClosestPoints(args).find((item) => item.closest);
    if (!selected) return null;
    const plugin = getSeriesPlugin(selected.series.type, args.registry);
    return toPublicInteractionItem(
        plugin.interaction?.getClosestItem?.(selected) ??
            ({
                point: selected.data,
                series: selected.series,
            } as ChartInteractionItem),
    );
}
