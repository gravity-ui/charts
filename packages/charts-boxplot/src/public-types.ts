import type {
    BaseDataLabels,
    BaseSeries,
    BaseSeriesData,
    BaseSeriesLegend,
    BasicHoverState,
    BasicInactiveState,
    ChartInteractionItem,
    ChartInteractionSeries,
} from '@gravity-ui/charts';
import type {PointMarkerOptions} from '@gravity-ui/charts/plugin';

/** Values supplied by the data source, ordered low ≤ q1 ≤ median ≤ q3 ≤ high. */
export interface BoxplotStats {
    /** Lower whisker endpoint. */
    low: number;
    q1: number;
    median: number;
    q3: number;
    /** Upper whisker endpoint. */
    high: number;
    /** Individual values outside the whiskers, in source order. Repetitions are preserved. */
    outliers?: number[];
}

export interface BoxplotSeriesData<T = unknown> extends BoxplotStats, BaseSeriesData<T> {
    /** Category name or zero-based index in xAxis.categories. */
    x: string | number;
}

export interface BoxplotDataLabels extends BaseDataLabels {
    /**
     * Show one label at the selected statistic.
     * @default false
     */
    enabled?: boolean;
    /**
     * - `'low'`: Lower whisker.
     * - `'q1'`: First quartile.
     * - `'median'`: Median.
     * - `'q3'`: Third quartile.
     * - `'high'`: Upper whisker.
     * @default 'median'
     */
    statistic?: 'low' | 'q1' | 'median' | 'q3' | 'high';
}

export interface BoxplotSeries<T = unknown> extends BaseSeries<T> {
    type: 'boxplot';
    name: string;
    data: BoxplotSeriesData<T>[];
    color?: string;
    legend?: BaseSeriesLegend;
    /** Index of a linear Y axis. Defaults to 0. */
    yAxis?: number;
    /** Corner radius in pixels. Set to zero to override the shared radius. */
    borderRadius?: number;
    dataLabels?: BoxplotDataLabels;
}

export interface BoxplotSeriesOptions {
    /** Fraction of the category band reserved between groups. Defaults to 0.1. */
    groupPadding?: number;
    /** Fraction of each slot reserved between boxes. Defaults to 0.2. */
    barPadding?: number;
    /** Maximum box width in pixels. Defaults to 50. */
    barMaxWidth?: number;
    /** Stroke width in pixels. Defaults to 1. */
    borderWidth?: number;
    /** Radius in pixels for all four corners of the box. Defaults to 0. */
    borderRadius?: number;
    median?: {lineWidth?: number; lineColor?: string};
    whiskers?: {
        lineWidth?: number;
        /** Pixels or percentage of the rendered box width, capped at that width. Defaults to '50%'. */
        capWidth?: number | string;
    };
    /** Every supplied outlier is drawn. The default marker is a circle of radius 3 px. */
    outliers?: {marker?: Omit<PointMarkerOptions, 'enabled'>};
    states?: {hover?: BasicHoverState; inactive?: BasicInactiveState};
}

export interface BoxplotInteractionItem extends ChartInteractionItem<BoxplotSeriesData, 'boxplot'> {
    /** Index in point.outliers when the selected part is a marker. */
    outlierIndex?: number;
}

export interface BoxplotTooltipChunk {
    series: ChartInteractionSeries<'boxplot'> & Pick<BoxplotSeries, 'color' | 'tooltip' | 'yAxis'>;
    data: BoxplotSeriesData;
    outlierIndex?: number;
}
