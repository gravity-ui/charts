import type {
    BasePreparedSeries,
    SeriesPlugin,
    SeriesShapeData,
    SvgLabel,
    getSymbolBounds,
} from '@gravity-ui/charts/core';

import type {
    BoxplotDataLabels,
    BoxplotInteractionItem,
    BoxplotSeries,
    BoxplotSeriesData,
    BoxplotSeriesOptions,
    BoxplotTooltipChunk,
} from './public-types.js';

export interface PreparedSeries extends BasePreparedSeries {
    type: 'boxplot';
    yAxis: number;
    data: BoxplotSeriesData[];
    categories: readonly string[];
    borderRadius: number;
    dataLabels: BoxplotDataLabels;
}

export const statistics = ['low', 'q1', 'median', 'q3', 'high'] as const;
export type Statistic = (typeof statistics)[number];
export interface Segment {
    start: [number, number];
    end: [number, number];
    width: number;
}

export interface Box extends SeriesShapeData {
    data: BoxplotSeriesData;
    series: PreparedSeries;
    color: string;
    x: number;
    center: number;
    clip?: {id: string; top: number; height: number; width: number};
    y: Record<Statistic, number>;
    rect: {x: number; y: number; width: number; height: number; borderRadius: number[]};
    borderWidth: number;
    whiskers: Segment[];
    median: Segment;
    marker: Parameters<typeof getSymbolBounds>[0] & {bounds: ReturnType<typeof getSymbolBounds>};
    outliers: number[];
    svgLabels: SvgLabel[];
}

export interface BoxplotTypes {
    raw: BoxplotSeries;
    prepared: PreparedSeries;
    options: {boxplot: BoxplotSeriesOptions};
    shape: Box;
    tooltipChunk: BoxplotTooltipChunk;
    interaction: BoxplotInteractionItem;
}

export type BoxplotPlugin = SeriesPlugin<BoxplotTypes>;
