import type {SeriesShapeData} from '~core/shapes/types';

import type {ChartSeriesOptions, LabelData} from '../../types';

import type {PreparedWaterfallSeries, PreparedWaterfallSeriesData} from './prepared-series';
import type {TooltipDataChunkWaterfall} from './public-types';

export interface WaterfallInterval {
    start: number;
    end: number;
    previousIndex: number | undefined;
}

export type PreparedWaterfallData = {
    x: number;
    y: number;
    width: number;
    height: number;
    /** Running balance in plot coordinates, before clipping the column. */
    endY: number;
    previousIndex: number | undefined;
    opacity: number | null;
    series: PreparedWaterfallSeries;
    data: PreparedWaterfallSeriesData;
    label?: LabelData;
    subTotal: number;
} & SeriesShapeData;

export interface WaterfallTooltipChunk extends Omit<TooltipDataChunkWaterfall, 'series'> {
    series: PreparedWaterfallSeries;
}

export type WaterfallPluginOptions = Pick<ChartSeriesOptions, 'waterfall'>;
