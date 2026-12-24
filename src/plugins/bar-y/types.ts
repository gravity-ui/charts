import type {HtmlLabel, SeriesShapeGroup} from '~core/shapes/types';

import type {ChartSeriesOptions, LabelData} from '../../types';

import type {PreparedBarYSeries} from './prepared-series';
import type {TooltipDataChunkBarY} from './public-types';

export type PreparedBarYData = Omit<TooltipDataChunkBarY, 'series'> & {
    x: number;
    y: number;
    width: number;
    height: number;
    color: string;
    borderWidth: number;
    borderColor: string;
    /** Resolved corner radius; zero for segments without rounded corners. */
    borderRadius: number;
    roundedSide: 'left' | 'right';
    opacity: number;
    series: PreparedBarYSeries;
};

export interface BarYShapesArgs extends SeriesShapeGroup<PreparedBarYData> {
    svgLabels: LabelData[];
    htmlLabels: (HtmlLabel & {series: PreparedBarYSeries})[];
}

export interface BarYTooltipChunk extends Omit<TooltipDataChunkBarY, 'series'> {
    series: PreparedBarYSeries;
}

export type BarYPluginOptions = Pick<ChartSeriesOptions, 'bar-y'>;
