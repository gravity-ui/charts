import type {
    BasePreparedSeries,
    PointMarkerOptions,
    SeriesPlugin,
    SeriesShapeData,
    SvgLabel,
} from '@gravity-ui/charts/plugin';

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
    leftHalf: boolean;
    y: Record<Statistic, number>;
    width: number;
    height: number;
    radius: number;
    borderWidth: number;
    whiskers: Segment[];
    median: Segment;
    marker: {
        radius: number;
        strokeWidth: number;
        symbolType: NonNullable<PointMarkerOptions['symbol']>;
    };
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
