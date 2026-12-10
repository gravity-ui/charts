import type {SeriesShapeGroup} from '~core/shapes/types';

import type {ChartSeriesOptions, HtmlItem, LabelData} from '../../types';

import type {PreparedScatterSeries} from './prepared-series';
import type {ScatterClusterData, ScatterSeriesData, TooltipDataChunkScatter} from './public-types';

interface PointData {
    x: number;
    y: number;
    opacity: number | null;
    data: ScatterClusterData;
    sourceData?: ScatterSeriesData;
    series: PreparedScatterSeries;
    color: string;
}

export interface ScatterSvgLabelData extends LabelData {
    cluster?: true;
}

export type MarkerData = {
    point: PointData;
    active: boolean;
    hovered: boolean;
    htmlElements: HtmlItem[];
    clipped: boolean;
};

export type PreparedScatterData = MarkerData;

export interface PreparedScatterShapeData extends SeriesShapeGroup<PreparedScatterData> {
    svgLabels: ScatterSvgLabelData[];
}

export interface ScatterTooltipChunk extends Omit<TooltipDataChunkScatter, 'series'> {
    series: PreparedScatterSeries;
}

export type ScatterPluginOptions = Pick<ChartSeriesOptions, 'scatter'>;
