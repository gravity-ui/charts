import type {SeriesShapeData} from '~core/shapes/types';

import type {ChartSeriesOptions, LabelData} from '../../types';

import type {PreparedXRangeSeries} from './prepared-series';
import type {TooltipDataChunkXRange} from './public-types';

export type PreparedXRangeData = Omit<TooltipDataChunkXRange, 'series'> & {
    x: number;
    y: number;
    width: number;
    height: number;
    borderWidth: number;
    color: string;
    series: PreparedXRangeSeries;
    svgLabels: LabelData[];
} & SeriesShapeData;

export interface XRangeTooltipChunk extends Omit<TooltipDataChunkXRange, 'series'> {
    series: PreparedXRangeSeries;
}

export type XRangePluginOptions = Pick<ChartSeriesOptions, 'x-range'>;
