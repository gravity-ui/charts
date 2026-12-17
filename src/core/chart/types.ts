import type {ChartBrush, ChartMargin, ChartNumberFormat, ChartZoom, DeepRequired} from '../types';

export type PreparedZoom = DeepRequired<Omit<ChartZoom, 'enabled' | 'brush'>> &
    DeepRequired<{brush: ChartBrush}>;

export type PreparedChart = {
    margin: ChartMargin;
    /** The chart's number format settings, a copy of `chart.numberFormat`. */
    numberFormat: ChartNumberFormat;
    zoom: PreparedZoom | null;
};
