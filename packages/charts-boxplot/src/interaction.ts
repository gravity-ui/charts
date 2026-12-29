import {
    getDistanceToStrokedSegment,
    getDistanceToSymbol,
    getRectDistance,
    getTooltipColorSymbol,
    localizedTooltipRows,
} from '@gravity-ui/charts/core';
import type {TooltipRowDef} from '@gravity-ui/charts/core';

import {i18n} from './i18n.js';
import type {BoxplotTooltipChunk} from './public-types.js';
import {getTargetElements} from './renderer.js';
import {statistics} from './types.js';
import type {Box, BoxplotPlugin, Segment, Statistic} from './types.js';

export const interaction: BoxplotPlugin['interaction'] = {
    getTargetElements,
    getClosestItem: ({data: point, series, outlierIndex}) =>
        outlierIndex === undefined ? {point, series} : {point, series, outlierIndex},
    prepareNearestData: ({data}) =>
        data.flatMap((box) => {
            const item = {point: box.data, series: box.series};
            return [
                ...statistics.map((key) => ({
                    position: [box.x, box.y[key]] as [number, number],
                    item,
                })),
                ...box.outliers.map((y, outlierIndex) => ({
                    position: [box.x, y] as [number, number],
                    item: {...item, outlierIndex},
                })),
            ];
        }),
};

function hitTest(box: Box, point: [number, number]) {
    const {x, rect, marker, clip} = box;
    if (clip && (point[1] < clip.top || point[1] > clip.top + clip.height)) {
        return {distance: Infinity};
    }
    let distance =
        rect.height > 0
            ? Math.max(0, getRectDistance(rect, ...point) - box.borderWidth / 2)
            : Infinity;
    function measureSegment(segment: Segment) {
        if (segment.width > 0) {
            distance = Math.min(
                distance,
                getDistanceToStrokedSegment({
                    point,
                    start: segment.start,
                    end: segment.end,
                    halfWidth: segment.width / 2,
                    startCap: 'butt',
                    endCap: 'butt',
                }),
            );
        }
    }
    measureSegment(box.median);
    box.whiskers.forEach(measureSegment);
    // Search in reverse paint order so the topmost marker wins.
    const {bounds} = marker;
    const dx = Math.max(0, x - bounds.left - point[0], point[0] - x - bounds.right);
    for (let index = box.outliers.length - 1; index >= 0; index--) {
        const cy = box.outliers[index];
        const dy = Math.max(0, cy - bounds.top - point[1], point[1] - cy - bounds.bottom);
        if (dx * dx + dy * dy > distance * distance) {
            continue;
        }
        const d = getDistanceToSymbol({...marker, point, center: [x, cy]});
        if (d === 0) {
            return {distance: 0, outlierIndex: index};
        }
        distance = Math.min(distance, d);
    }
    return {distance};
}

const tooltipStatistics = [...statistics].reverse();

const rows = localizedTooltipRows(i18n, (chunk: BoxplotTooltipChunk, t) => {
    const result: TooltipRowDef<BoxplotTooltipChunk>[] = [
        {
            id: 'series',
            cells: [
                {
                    id: 'color',
                    source: 'color',
                    format: {
                        type: 'custom',
                        formatter: ({value}) =>
                            typeof document === 'undefined'
                                ? ''
                                : getTooltipColorSymbol({color: String(value)}),
                    },
                    width: '16px',
                },
                {id: 'name', source: 'series.name'},
                {id: 'space', source: () => ''},
            ],
        },
    ];
    const add = (id: Statistic | 'outlier', value: number) => {
        result.push({
            id,
            cells: [
                {id: 'space', source: () => ''},
                {id: 'name', source: () => t(`label_${id}`)},
                {id: 'value', source: () => value, align: 'end'},
            ],
        });
    };
    for (const key of tooltipStatistics) add(key, chunk.data[key]);
    const outlier =
        chunk.outlierIndex === undefined ? undefined : chunk.data.outliers?.[chunk.outlierIndex];
    if (outlier !== undefined) {
        add('outlier', outlier);
    }
    return result;
});

export const tooltip: BoxplotPlugin['tooltip'] = {
    prepareData: ({data, position, measureDistance}) => ({
        xLookupPoints: data.map((box, priority) => {
            const {distance, outlierIndex} = hitTest(box, position);
            return {
                series: box.series,
                data: box.data,
                color: box.color,
                x: box.center,
                sourceX: box.x,
                y0: Math.min(box.y.low, box.y.high),
                y1: Math.max(box.y.low, box.y.high),
                hitTest: {distance, priority},
                distance: measureDistance ? distance : undefined,
                ...(outlierIndex === undefined ? {} : {outlierIndex}),
            };
        }),
    }),
    getValue: () => undefined,
    header: {
        axis: 'x',
        getValue: ({item, xAxis}) =>
            typeof item.data.x === 'number'
                ? (xAxis?.categories?.[item.data.x] ?? item.data.x)
                : item.data.x,
    },
    rows,
};
