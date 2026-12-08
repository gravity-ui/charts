import type {SERIES_TYPE, SymbolType} from '~core/constants';
import type {
    BaseDataLabels,
    BaseSeries,
    BaseSeriesData,
    BaseSeriesLegend,
} from '~core/types/chart/base';
import type {Halo} from '~core/types/chart/halo';
import type {RectLegendSymbolOptions} from '~core/types/chart/legend';
import type {PointMarkerOptions} from '~core/types/chart/marker';
import type {
    BasicHoverState,
    BasicInactiveState,
    ChartSeriesRangeSliderOptions,
} from '~core/types/chart/series';
import type {MeaningfulAny, PointPosition} from '~core/types/misc';

export interface ScatterClusterData<T = MeaningfulAny> extends ScatterSeriesData<T> {
    /** Derived metadata present only on cluster points returned to tooltip and click callbacks. */
    cluster?: {
        /** Number of original points in the cluster; always equals `points.length`. */
        size: number;
        /** Original points with their coordinates and custom fields unchanged. */
        points: ScatterSeriesData<T>[];
    };
}

export interface ScatterClusterLayoutAlgorithmOptions {
    /**
     * Algorithm used to group visible points.
     *
     * - `'grid'`: Group points that fall in the same square cell.
     * @default 'grid'
     */
    type?: 'grid';
    /**
     * Side length of a square grid cell. Numbers and `px` strings are pixels;
     * percentages are relative to the plot width. Recomputed on resize and zoom.
     * @default 50
     * @exclusiveMinimum 0
     */
    gridSize?: number | string;
}

/** Options for the count label centered inside a cluster marker. */
export interface ScatterClusterDataLabelsOptions extends Pick<
    BaseDataLabels,
    'enabled' | 'style' | 'format' | 'allowOverlap'
> {}

export interface ScatterClusterOptions {
    /**
     * Whether to cluster visible points. Existing scatter behavior is unchanged when disabled.
     * @default false
     */
    enabled?: boolean;
    /** Grid layout settings; only the `grid` algorithm is supported. */
    layoutAlgorithm?: ScatterClusterLayoutAlgorithmOptions;
    /**
     * Placement of cluster markers that overlap other clusters or single points in the same series.
     * Only cluster markers can move, and only within their original grid cells;
     * source coordinates and membership remain unchanged. Separation is best-effort.
     *
     * - `'allow'`: Leave cluster markers at their centroids.
     * - `'shift'`: Move overlapping cluster markers within their cells when space permits.
     * @default 'allow'
     */
    overlapMode?: 'allow' | 'shift';
    /**
     * Minimum number of points required to form a cluster; must be an integer of at least 2.
     * @default 2
     * @minimum 2
     * @multipleOf 1
     */
    minimumClusterSize?: number;
    /** Marker appearance, using `PointMarkerOptions`; the default cluster radius is 8 pixels. */
    marker?: PointMarkerOptions;
    /** Centered count label options. Enabled by default; `allowOverlap` defaults to `true`. */
    dataLabels?: ScatterClusterDataLabelsOptions;
}

export interface ScatterSeriesData<T = MeaningfulAny> extends BaseSeriesData<T> {
    /**
     * The `x` value of the point. Depending on the context , it may represents:
     * - numeric value (for `linear` x axis)
     * - timestamp value (for `datetime` x axis)
     * - x axis category value (for `category` x axis). If the type is a string, then it is a category value itself. If the type is a number, then it is the index of an element in the array of categories described in `xAxis.categories`
     */
    x?: string | number | null;
    /**
     * The `y` value of the point. Depending on the context , it may represents:
     * - numeric value (for `linear` y axis)
     * - timestamp value (for `datetime` y axis)
     * - y axis category value (for `category` y axis). If the type is a string, then it is a category value itself. If the type is a number, then it is the index of an element in the array of categories described in `yAxis[0].categories`
     */
    y?: string | number | null;
    /**
     * Corresponding value of axis category.
     * @deprecated use `x` or `y` instead
     */
    category?: string;
    /** Data label value of the point. If not specified, the y value is used. */
    label?: string | number;
    /** Individual radius for the point. */
    radius?: number;
    /** Individual opacity for the point. */
    opacity?: number;
}

export interface ScatterSeries<T = MeaningfulAny> extends BaseSeries {
    /** Scatter series: individual points positioned by X and Y values. */
    type: typeof SERIES_TYPE.Scatter;
    data: ScatterSeriesData<T>[];
    /** The name of the series (used in legend, tooltip etc) */
    name: string;
    /** The main color of the series (hex, rgba) */
    color?: string;
    /** A predefined shape or symbol for the dot */
    symbolType?: `${SymbolType}`;
    /** Individual series legend options. Has higher priority than legend options in widget data */
    legend?: BaseSeriesLegend & {
        symbol?: RectLegendSymbolOptions;
    };
    /** Y-axis index (when using two axes) */
    yAxis?: number;
    /**
     * Defines how to handle null values in the data.
     *
     * - `'zero'`: Treat null values as zero
     * - `'skip'`: Omit data points with null values (don't render them)
     * @default 'skip'
     */
    nullMode?: 'zero' | 'skip';
    /**
     * Scatter point clustering. Supported only with linear X/Y axes or a datetime X axis
     * and linear Y axis. The range-slider overview remains unclustered.
     */
    cluster?: ScatterClusterOptions;
    /**
     * Options to configure how this series appears and behaves in the Range Slider component.
     */
    rangeSlider?: ChartSeriesRangeSliderOptions;
}

export type ScatterSeriesOptions = {
    /** Options for the series states that provide additional styling information to the series. */
    states?: {
        hover?: BasicHoverState & {
            marker?: PointMarkerOptions & {
                /** Options for the halo appearing around the hovered point */
                halo?: Halo;
            };
        };
        inactive?: BasicInactiveState;
    };
};

export interface TooltipDataChunkScatter<T = MeaningfulAny> {
    data: ScatterClusterData<T>;
    color?: string;
    /** Marker position in plot pixels; may differ from the data centroid when clustering shifts a marker. */
    displayPosition?: PointPosition;
    series: {
        type: ScatterSeries['type'];
        /** Assigned Y axis index; defaults to 0. */
        yAxis?: ScatterSeries['yAxis'];
        id: string;
        name: string;
        tooltip?: BaseSeries['tooltip'];
    };
}
