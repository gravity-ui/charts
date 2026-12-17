import type {SERIES_TYPE} from '~core/constants';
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
import type {RectLegendSymbolOptions} from '~core/types/chart/legend';
import type {
    BasicHoverState,
    BasicInactiveState,
    ChartSeriesOptions,
    ChartSeriesRangeSliderOptions,
} from '~core/types/chart/series';
import type {MeaningfulAny} from '~core/types/misc';

import type {BarSeriesDataLabelPlacementOptions} from '../bar-data-labels';
import type {PointStackLabelsOptions, StackLabelsOptions} from '../stack-labels-types';

export interface BarXSeriesData<T = MeaningfulAny> extends BaseSeriesData<T> {
    /**
     * The `x` value of the bar. Depending on the context , it may represents:
     * - numeric value (for `linear` x axis)
     * - timestamp value (for `datetime` x axis)
     * - x axis category value (for `category` x axis). If the type is a string, then it is a category value itself. If the type is a number, then it is the index of an element in the array of categories described in `xAxis.categories`
     */
    x?: string | number;
    /**
     * The `y` value of the bar. Depending on the context , it may represents:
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
    /** Data label value of the bar-x column. If not specified, the y value is used. */
    label?: string | number;
    /** Override stack total visibility for this point. */
    stackLabels?: PointStackLabelsOptions;
    /**
     * Individual opacity for the bar-x column. Omitted or null values inherit series opacity.
     * @minimum 0
     * @maximum 1
     */
    opacity?: number | null;
    /**
     * Annotation displayed near this data point as a bubble with text label.
     * Useful for highlighting specific values, events, or adding contextual notes.
     */
    annotation?: ChartPointAnnotation;
}

/**
 * Formatter context. `percentage` is provided only for percent stacking.
 */
export interface BarXFormatContext<T = MeaningfulAny>
    extends CustomFormatContext, PercentageFormatContext {
    data?: BarXSeriesData<T>;
}

export type BarXValueFormat<T = MeaningfulAny> = ValueFormat<BarXFormatContext<T>>;

export interface BarXSeries<T = MeaningfulAny> extends BaseSeries {
    /** Bar-X series: vertical columns for values along the X axis. */
    type: typeof SERIES_TYPE.BarX;
    data: BarXSeriesData<T>[];
    /** The name of the series (used in legend, tooltip etc) */
    name: string;
    /** The main color of the series (hex, rgba) */
    color?: string;
    /**
     * Opacity of the bar fill and border. Does not affect normal data labels.
     * Point opacity takes precedence. Omitted or null values inherit `series.options['bar-x'].opacity` (default 1).
     * The inactive state's opacity multiplies the resolved bar opacity.
     * @minimum 0
     * @maximum 1
     */
    opacity?: number | null;
    /**
     * The width of the border in pixels, drawn inside each bar.
     * Ignored in the range slider and when the bar width or height is at most twice the border width.
     * @default 0
     */
    borderWidth?: number;
    /**
     * The border color. Defaults to `var(--gcharts-shape-border-color)`.
     */
    borderColor?: string;
    /**
     * The corner radius at the value end of each bar, in pixels.
     * For stacks, only the outer ends of the positive and negative stacks are rounded.
     * @default 0
     */
    borderRadius?: number;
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
    /**
     * Whether to place bars or stacks side by side.
     * When false, bars share the category center without taking up grouped slots.
     * Stacking within each stackId is preserved; non-stacked bars start at the value-axis
     * baseline. All series in the same stack must use the same grouping value; omitted
     * grouping means true. Set false on all series in a stack to overlay the whole stack.
     * Later series cover earlier ones, including their borders.
     * @default true
     */
    grouping?: boolean;
    /**
     * Padding as a fraction of the allocated bar slot. Larger values make thinner bars,
     * centered in the same slot. Must be a finite number in [0, 1].
     * Inherits `series.options['bar-x'].barPadding` (default 0.2).
     * Stacks use the largest resolved padding among all their series, including hidden ones.
     * Padding is applied before barMaxWidth and minimum thickness limits.
     * @minimum 0
     * @maximum 1
     */
    barPadding?: number;
    /**
     * Maximum bar thickness in pixels.
     * Must be a finite number greater than or equal to 1. Inherits `series.options['bar-x'].barMaxWidth`
     * (default 50). Stacks use the smallest resolved limit, including hidden series.
     * Applied after barPadding; the minimum rendered thickness is 1 pixel.
     * @minimum 1
     */
    barMaxWidth?: number;
    dataLabels?: Omit<BaseDataLabels, 'format'> &
        BarSeriesDataLabelPlacementOptions &
        ChartSeriesOptions['dataLabels'] & {
            /** Formatting settings for labels. Percent stacks provide `percentage` to custom formatters. */
            format?: BarXValueFormat<T>;
        };
    tooltip?: Omit<NonNullable<BaseSeries['tooltip']>, 'valueFormat'> & {
        /** Formatting settings for tooltip values. Percent stacks provide `percentage` to custom formatters. */
        valueFormat?: BarXValueFormat<T>;
    };
    /** Individual series legend options. Has higher priority than legend options in widget data */
    legend?: BaseSeriesLegend & {
        symbol?: RectLegendSymbolOptions;
    };
    /** Y-axis index (when using two axes) */
    yAxis?: number;
    /**
     * Specifies how null or undefined values should be handled in the series.
     *
     * - `'skip'`: Omit data points with null values (no bar shown)
     * - `'zero'`: Treat null values as zero
     * @default 'skip'
     */
    nullMode?: 'zero' | 'skip';
    /**
     * Options to configure how this series appears and behaves in the Range Slider component.
     */
    rangeSlider?: ChartSeriesRangeSliderOptions;
}

export type BarXSeriesOptions<T = MeaningfulAny> = {
    /**
     * Default opacity of the bar fill and border. Does not affect normal data labels.
     * Individual series and point opacity take precedence. Null resolves to 1.
     * @minimum 0
     * @maximum 1
     * @default 1
     */
    opacity?: number | null;
    /** Total labels for each visible stack, grouped by category, stackId and value axis. */
    stackLabels?: StackLabelsOptions<T>;
    /**
     * The maximum allowed pixel width for a column.
     * This prevents the columns from becoming too wide when there is a small number of points in the chart.
     * Can be overridden by barMaxWidth on individual series.
     * @default 50
     */
    barMaxWidth?: number;
    /**
     * Padding between each bar as a fraction of the space allocated per bar.
     * Can be overridden by barPadding on individual series.
     * @default 0.2
     */
    barPadding?: number;
    /**
     * Padding between each value groups, in x axis units
     * @default 0.1
     */
    groupPadding?: number;
    /**
     * The width of the border in pixels, drawn inside each bar.
     * Ignored in the range slider and when the bar width or height is at most twice the border width.
     * Individual series options take precedence.
     * @default 0
     */
    borderWidth?: number;
    /**
     * The border color. Defaults to `var(--gcharts-shape-border-color)`.
     * Individual series options take precedence.
     */
    borderColor?: string;
    /**
     * The corner radius at the value end of each bar, in pixels.
     * For stacks, only the outer ends of the positive and negative stacks are rounded.
     * @default 0
     */
    borderRadius?: number;
    /**
     * The distance between the shapes of the stacked values, in pixels.
     * @default 1
     */
    stackGap?: number;
    dataSorting?: {
        /**
         * Determines what data value should be used to sort by.
         * Possible values are undefined to disable, "name" to sort by series name or "y"
         */
        key?: 'name' | 'y' | undefined;
        /**
         * Sorting direction.
         * @default 'asc'
         */
        direction?: 'asc' | 'desc';
    };
    /** Options for the series states that provide additional styling information to the series. */
    states?: {
        hover?: BasicHoverState;
        /** Opacity multiplies the resolved bar opacity; SVG data labels use it directly. */
        inactive?: BasicInactiveState;
    };
    /** Default annotation settings for all bar-x data points */
    annotation?: ChartAnnotationSeriesOptions;
};

export interface TooltipDataChunkBarX<T = MeaningfulAny> {
    data: BarXSeriesData<T>;
    series: BarXSeries<T>;
    /** Value share in the stack. Present only for percent stacking. */
    percentage?: number;
}
