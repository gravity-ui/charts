import type {SeriesShapeData} from '~core/shapes/types';

import type {LabelData} from '../../types';

import type {PreparedXRangeSeries} from './prepared-series';
import type {TooltipDataChunkXRange} from './public-types';

export type PreparedXRangeData = Omit<TooltipDataChunkXRange, 'series'> & {
    x: number;
    y: number;
    width: number;
    height: number;
    color: string;
    series: PreparedXRangeSeries;
    svgLabels: LabelData[];
} & SeriesShapeData;

export interface XRangeTooltipChunk extends Omit<TooltipDataChunkXRange, 'series'> {
    series: PreparedXRangeSeries;
}
