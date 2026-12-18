import type {ChartBrush, ChartFormats, ChartMargin, ChartZoom, DeepRequired} from '../types';

export type PreparedZoom = DeepRequired<Omit<ChartZoom, 'enabled' | 'brush'>> &
    DeepRequired<{brush: ChartBrush}>;

export type PreparedChart = {
    margin: ChartMargin;
    /** The chart's formatting defaults, a copy of `chart.formats`. */
    formats: Required<ChartFormats>;
    zoom: PreparedZoom | null;
};
