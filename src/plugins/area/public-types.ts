import type {SERIES_TYPE, SymbolType} from '~core/constants';
import type {
    ChartAnnotationSeriesOptions,
    ChartPointAnnotation,
} from '~core/types/chart/annotation';
import type {
    BaseDataLabels,
    BaseSeries,
    BaseSeriesData,
    BaseSeriesLegend,
    CustomFormatContext,
    PercentageFormatContext,
    ValueFormat,
} from '~core/types/chart/base';
import type {SeriesColor} from '~core/types/chart/gradient';
import type {Halo} from '~core/types/chart/halo';
import type {SeriesInterpolation} from '~core/types/chart/interpolation';
import type {RectLegendSymbolOptions} from '~core/types/chart/legend';
import type {PointMarkerOptions} from '~core/types/chart/marker';
import type {
    BasicHoverState,
    BasicInactiveState,
    ChartSeriesRangeSliderOptions,
} from '~core/types/chart/series';
import type {MeaningfulAny} from '~core/types/misc';

import type {PointStackLabelsOptions, StackLabelsOptions} from '../stack-labels-types';

export interface AreaSeriesData<T = MeaningfulAny> extends BaseSeriesData<T> {
    /**
     * The `x` value of the point. Depending on the context , it may represents:
     * - numeric value (for `linear` x axis)
     * - timestamp value (for `datetime` x axis)
     * - x axis category value (for `category` x axis). If the type is a string, then it is a category value itself. If the type is a number, then it is the index of an element in the array of categories described in `xAxis.categories`
     */
    x?: string | number;
    /**
     * The `y` value of the point. Depending on the context , it may represents:
     * - numeric value (for `linear` y axis)
     * - timestamp value (for `datetime` y axis)
     * - y axis category value (for `category` y axis). If the type is a string, then it is a category value itself. If the type is a number, then it is the index of an element in the array of categories described in `yAxis[0].categories`
     */
    y?: string | number | null;
    /** Data label value of the point. If not specified, the y value is used. */
    label?: string | number;
    /** Override stack total visibility for this point. */
    stackLabels?: PointStackLabelsOptions;
    /** Individual marker options for the point. */
    marker?: {
        /** Fill color of the marker for this point */
        color?: string;
        /** States for a single point marker. */
        states?: {
            /** The normal state of a single point marker. */
            normal?: {
                /**
                 * Enable or disable the point marker.
                 * @default false
                 */
                enabled: boolean;
            };
        };
    };
    /**
     * Annotation displayed near this data point as a bubble with text label and optional marker.
     * Useful for highlighting specific values, events, or adding contextual notes.
     */
    annotation?: ChartPointAnnotation;
}

export type AreaMarkerSymbol = `${SymbolType}`;

export interface AreaMarkerOptions extends PointMarkerOptions {
    symbol?: AreaMarkerSymbol;
}

/**
 * Formatter context. `percentage` is provided only for percent stacking.
 * Shares include isolated data points even when gaps prevent them from contributing to the filled area.
 */
export interface AreaFormatContext<T = MeaningfulAny>
    extends CustomFormatContext, PercentageFormatContext {
    data?: AreaSeriesData<T>;
}

export type AreaValueFormat<T = MeaningfulAny> = ValueFormat<AreaFormatContext<T>>;

export interface AreaSeries<T = MeaningfulAny> extends BaseSeries {
    /** Area series: a line with the region below it filled. */
    type: typeof SERIES_TYPE.Area;
    data: AreaSeriesData<T>[];
    /** The name of the series (used in legend, tooltip etc) */
    name: string;
    /**
     * Whether to stack the values of each series on top of each other.
     * Possible values are undefined to disable, "normal" to stack by value or "percent"
     * Percent stacking supports only non-negative values.
     */
    stacking?: 'normal' | 'percent';
    /** This option allows grouping series in a stacked chart */
    stackId?: string;
    /** Override plugin stack label options. Only enabled series contribute to totals. */
    stackLabels?: StackLabelsOptions<T>;
    dataLabels?: Omit<BaseDataLabels, 'format'> & {
        /** Formatting settings for labels. Percent stacks provide `percentage` to custom formatters. */
        format?: AreaValueFormat<T>;
    };
    tooltip?: Omit<NonNullable<BaseSeries['tooltip']>, 'valueFormat'> & {
        /** Formatting settings for tooltip values. Percent stacks provide `percentage` to custom formatters. */
        valueFormat?: AreaValueFormat<T>;
    };
    /** The solid or linear-gradient color of the line and the default color of the area fill. */
    color?: SeriesColor;
    /**
     * An optional solid or linear-gradient override for the area fill.
     * When omitted, the area fill inherits `color`.
     */
    fillColor?: SeriesColor;
    /**
     * Fill opacity for this area. Overrides `series.options.area.opacity`.
     * @default 0.75
     */
    opacity?: number;
    /**
     * Pixel width of the graph line.
     * @default 1
     */
    lineWidth?: number;
    /** Individual series legend options. Has higher priority than legend options in widget data */
    legend?: BaseSeriesLegend & {
        symbol?: RectLegendSymbolOptions;
    };
    /** Options for the point markers of line in area series */
    marker?: AreaMarkerOptions;
    /** Y-axis index (when using two axes) */
    yAxis?: number;
    /**
     * Specifies how null or undefined values should be handled in the series.
     *
     * - `'connect'`: Connect points across null values (skip nulls in rendering). **Not supported with `stacking`.**
     * - `'zero'`: Treat null values as zero
     * - `'skip'`: Omit the data point (creates gap in area)
     * @default 'skip'
     */
    nullMode?: 'connect' | 'zero' | 'skip';
    /**
     * Shape between observations; straight segments by default.
     * Use identical interpolation settings within a stack.
     */
    interpolation?: SeriesInterpolation;
    /**
     * Options to configure how this series appears and behaves in the Range Slider component.
     */
    rangeSlider?: ChartSeriesRangeSliderOptions;
}

export type AreaSeriesOptions<T = MeaningfulAny> = {
    /** Total labels on the outer stack boundary, grouped by X value, stackId and value axis. */
    stackLabels?: StackLabelsOptions<T>;
    /**
     * Default fill opacity for area series.
     * Individual series opacity takes precedence.
     * @minimum 0
     * @maximum 1
     * @default 0.75
     */
    opacity?: number;
    /**
     * Pixel width of the graph line.
     * @default 1
     */
    lineWidth?: number;
    /** Options for the series states that provide additional styling information to the series. */
    states?: {
        hover?: BasicHoverState & {
            marker?: PointMarkerOptions & {
                /** Halo around the hovered marker. Disabled by default. */
                halo?: Halo;
            };
        };
        inactive?: BasicInactiveState;
    };
    /** Options for the point markers of line series */
    marker?: PointMarkerOptions;
    /** Default annotation settings for all area data points */
    annotation?: ChartAnnotationSeriesOptions;
};

export interface TooltipDataChunkArea<T = MeaningfulAny> {
    data: AreaSeriesData<T>;
    /** Resolved fill color of the marker for the hovered point, when available. */
    color?: string;
    /** Value share in the stack. Present only for percent stacking. */
    percentage?: number;
    series: {
        type: AreaSeries['type'];
        /** Assigned Y axis index; defaults to 0. */
        yAxis?: AreaSeries['yAxis'];
        id: string;
        name: string;
        tooltip?: AreaSeries<T>['tooltip'];
    };
}
