import get from 'es-toolkit/compat/get';

import type {ChartInteractionItem, TooltipDataChunk} from '~core/types';

import {findSeriesPlugin, getSeriesPlugin} from '../series/seriesRegistry';
import type {SeriesRegistry} from '../series/seriesRegistry';
import type {ShapesBySeriesType} from '../shapes/types';

import {groupBy} from './array';
import {toPublicInteractionItem} from './chart-interaction';
import {getNearestItem} from './nearest-point';
import type {GetTooltipDataResult, LayerIndexes, TooltipCandidate} from './tooltip-helpers';
import {getClosestPointsByXValue, getSeriesLayer, isPointTooltipEnabled} from './tooltip-helpers';

interface GetClosestPointsArgs {
    registry?: SeriesRegistry;
    position: [number, number];
    shapesBySeriesType: ShapesBySeriesType;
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

    return candidates.map((candidate): TooltipDataChunk => {
        const {distance: _distance, ...chunk} = candidate;
        return candidate.closest && candidate !== winner?.chunk
            ? {...chunk, closest: false}
            : chunk;
    });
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
    const xLookupPoints: NonNullable<GetTooltipDataResult['xLookupPoints']> = [];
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

    if (xLookupPoints.length) {
        // The lookup picks the point of the nearest shape in the X column (see
        // `getClosestPointsByXValue`), so it competes with the distance of its own series.
        const chunks = getClosestPointsByXValue(pointerX, pointerY, xLookupPoints, layerIndexes);
        let winner = chunks.find((chunk) => chunk.closest);
        let contender = winner ? getContender(winner, winner.distance, layerIndexes) : undefined;

        if (measureDistance) {
            // A series on another X grid has no point in the column, but its shape may still be
            // the nearest one: it then joins with the point nearest to the pointer on its own grid.
            const columnSeries = new Set<string>(
                chunks.map((chunk) => get(chunk.series, 'id', '')),
            );
            for (const [id, points] of Object.entries(
                groupBy(xLookupPoints, (p) => get(p.series, 'id', '')),
            )) {
                if (columnSeries.has(id)) continue;
                // A continuous line can report a shared distance, while discrete shapes
                // measure each point separately. Compare the candidate we would return.
                const own = getClosestPointsByXValue(pointerX, pointerY, points).find(
                    (p) => p.closest,
                );
                if (own?.distance === undefined) continue;
                const candidate = getContender(own, own.distance, layerIndexes);
                if (!contender || isCloser(candidate, contender)) {
                    winner = own;
                    contender = candidate;
                }
            }
        }

        // The chunks are fresh copies, so the flag can be set in place and the contender
        // keeps pointing at the same object.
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

    return resolveClosest(result, contenders);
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
