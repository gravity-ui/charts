import type {GradientShapeData, SeriesShapeData} from '~core/shapes/types';

import type {ChartSeriesOptions, LabelData} from '../../types';

import type {PreparedAreaRangeSeries} from './prepared-series';
import type {AreaRangeSeriesData, TooltipDataChunkAreaRange} from './public-types';

export interface AreaRangePointData {
    color?: string;
    data: AreaRangeSeriesData;
    fill?: string;
    hiddenInLine?: boolean;
    hiddenInTooltip?: boolean;
    y0: number | null;
    y1: number | null;
    series: PreparedAreaRangeSeries;
    x: number;
    y: number | null;
}

export interface PreparedAreaRangeData extends SeriesShapeData, GradientShapeData {
    active: boolean;
    color: string;
    hovered: boolean;
    id: string;
    opacity: number;
    points: AreaRangePointData[];
    series: PreparedAreaRangeSeries;
    svgLabels: LabelData[];
    width: number;
}

export interface AreaRangeTooltipChunk extends Omit<TooltipDataChunkAreaRange, 'series'> {
    series: PreparedAreaRangeSeries;
}

export type AreaRangePluginOptions = Pick<ChartSeriesOptions, 'area-range'>;
