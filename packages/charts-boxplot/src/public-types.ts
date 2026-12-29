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
import type {PointMarkerOptions} from '@gravity-ui/charts/core';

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
    /**
     * Category name or zero-based index in xAxis.categories.
     * @minimum 0
     * @multipleOf 1
     */
    x: string | number;
    /** Label displayed above the upper whisker when data labels are enabled. Omit to hide it. */
    label?: string | number;
}

export interface BoxplotDataLabels extends BaseDataLabels {
    /**
     * Show labels for points with an explicit label value.
     * @default false
     */
    enabled?: boolean;
}

export interface BoxplotSeries<T = unknown> extends BaseSeries<T> {
    /** Distribution of values in one or more categories. */
    type: 'boxplot';
    name: string;
    data: BoxplotSeriesData<T>[];
    color?: string;
    legend?: BaseSeriesLegend;
    /**
     * Index of a linear Y axis.
     * @multipleOf 1
     * @minimum 0
     * @default 0
     */
    yAxis?: number;
    /**
     * Corner radius in pixels. Set to zero to override the shared radius.
     * @minimum 0
     */
    borderRadius?: number;
    dataLabels?: BoxplotDataLabels;
}

export interface BoxplotSeriesOptions {
    /**
     * Fraction of the category band reserved between groups.
     * @minimum 0
     * @maximum 1
     * @default 0.1
     */
    groupPadding?: number;
    /**
     * Fraction of each slot reserved between boxes.
     * @minimum 0
     * @maximum 1
     * @default 0.2
     */
    barPadding?: number;
    /**
     * Maximum box width in pixels.
     * @minimum 1
     * @default 50
     */
    barMaxWidth?: number;
    /**
     * Stroke width in pixels.
     * @minimum 0
     * @default 1
     */
    borderWidth?: number;
    /**
     * Radius in pixels for all four corners of the box.
     * @minimum 0
     * @default 0
     */
    borderRadius?: number;
    median?: {
        /**
         * @minimum 0
         * @default 2
         */
        lineWidth?: number;
        lineColor?: string;
    };
    whiskers?: {
        /**
         * @minimum 0
         * @default 1
         */
        lineWidth?: number;
        /**
         * Pixels or percentage of the rendered box width, capped at that width.
         * @minimum 0
         * @pattern ^(\d+(?:\.\d+)?|\.\d+)(px|%)$
         * @default 50%
         */
        capWidth?: number | string;
    };
    /** Every supplied outlier is drawn. The default marker is a circle of radius 3 px. */
    outliers?: {marker?: BoxplotMarker};
    states?: {hover?: BasicHoverState; inactive?: BasicInactiveState};
}

interface BoxplotMarker extends Omit<PointMarkerOptions, 'enabled'> {
    /**
     * @exclusiveMinimum 0
     * @default 3
     */
    radius?: number;
    /**
     * @minimum 0
     * @default 0
     */
    borderWidth?: number;
}

export interface BoxplotInteractionItem extends ChartInteractionItem<BoxplotSeriesData, 'boxplot'> {
    /** Index in point.outliers when the selected part is a marker. */
    outlierIndex?: number;
}

export interface BoxplotTooltipChunk {
    closest?: boolean;
    color?: string;
    series: ChartInteractionSeries<'boxplot'> & Pick<BoxplotSeries, 'color' | 'tooltip' | 'yAxis'>;
    data: BoxplotSeriesData;
    outlierIndex?: number;
}
