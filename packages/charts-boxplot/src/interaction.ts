import {
    getDistanceToStrokedSegment,
    getDistanceToSymbol,
    getRectDistance,
    getTooltipColorSymbol,
} from '@gravity-ui/charts/core';
import type {TooltipRowDef} from '@gravity-ui/charts/core';

import type {BoxplotTooltipChunk} from './public-types.js';
import {getTargetElements} from './renderer.js';
import {statistics} from './types.js';
import type {Box, BoxplotPlugin} from './types.js';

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
    const {x, y, width, height, radius, marker} = box;
    const rect = {
        x: x - width / 2,
        y: Math.min(y.q1, y.q3),
        width,
        height,
        borderRadius: [radius, radius, radius, radius],
    };
    let distance =
        height > 0 ? Math.max(0, getRectDistance(rect, ...point) - box.borderWidth / 2) : Infinity;
    for (const segment of [...box.whiskers, box.median]) {
        if (segment.width > 0)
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
    let outlierIndex: number | undefined;
    box.outliers.forEach((cy, index) => {
        const d = getDistanceToSymbol({...marker, point, center: [x, cy]});
        if (d <= distance) {
            distance = d;
            outlierIndex = index;
        }
    });
    return {distance, outlierIndex};
}

const names = {
    en: {
        high: 'Upper bound',
        q3: 'Q3',
        median: 'Median',
        q1: 'Q1',
        low: 'Lower bound',
        outlier: 'Outlier',
    },
    ru: {
        high: 'Верхняя граница',
        q3: 'Q3',
        median: 'Медиана',
        q1: 'Q1',
        low: 'Нижняя граница',
        outlier: 'Выброс',
    },
};

function rows(chunk: BoxplotTooltipChunk, lang?: string) {
    const labels = lang?.startsWith('ru') ? names.ru : names.en;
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
    const add = (id: keyof typeof labels, value: number) => {
        result.push({
            id,
            cells: [
                {id: 'space', source: () => ''},
                {id: 'name', source: () => labels[id]},
                {id: 'value', source: () => value, align: 'end'},
            ],
        });
    };
    for (const key of ['high', 'q3', 'median', 'q1', 'low'] as const) add(key, chunk.data[key]);
    const outlier =
        chunk.outlierIndex === undefined ? undefined : chunk.data.outliers?.[chunk.outlierIndex];
    if (outlier !== undefined) add('outlier', outlier);
    return result;
}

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
                y0: box.y.low,
                y1: box.y.high,
                hitTest: {distance, priority},
                distance: measureDistance ? distance : undefined,
                ...(distance === 0 && outlierIndex !== undefined ? {outlierIndex} : {}),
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
