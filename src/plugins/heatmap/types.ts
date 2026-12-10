import type {SeriesShapeData} from '~core/shapes/types';

import type {BaseTextStyle, ChartSeriesOptions} from '../../types';

import type {PreparedHeatmapSeries} from './prepared-series';
import type {HeatmapSeriesData, TooltipDataChunkHeatmap} from './public-types';

export type HeatmapItem = {
    x: number;
    y: number;
    width: number;
    height: number;
    color: string;
    borderColor: string | null;
    borderWidth: number | null;
    data: HeatmapSeriesData;
};

export type HeatmapLabel = {
    x: number;
    y: number;
    text: string;
    textAnchor: 'start' | 'end' | 'middle';
    style: BaseTextStyle;
};

export type PreparedHeatmapData = {
    series: PreparedHeatmapSeries;
    items: HeatmapItem[];
    labels: HeatmapLabel[];
} & SeriesShapeData;

export interface HeatmapTooltipChunk extends Omit<TooltipDataChunkHeatmap, 'series'> {
    series: PreparedHeatmapSeries;
}

export type HeatmapPluginOptions = Pick<ChartSeriesOptions, 'heatmap'>;
