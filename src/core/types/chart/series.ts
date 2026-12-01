import type {DashStyle, LineCap, LineJoin} from '../../constants';
import type {MeaningfulAny} from '../misc';
import type {SVGTextAttributes} from '../renderer';

import type {ChartAnnotationSeriesOptions} from './annotation';
import type {AreaSeries, AreaSeriesData} from './area';
import type {AreaRangeSeries, AreaRangeSeriesData} from './area-range';
import type {BarXSeries, BarXSeriesData} from './bar-x';
import type {BarYSeries, BarYSeriesData} from './bar-y';
import type {BaseTextStyle, ValueFormat} from './base';
import type {FunnelSeries, FunnelSeriesData} from './funnel';
import type {Halo} from './halo';
import type {HeatmapSeries, HeatmapSeriesData} from './heatmap';
import type {LineSeries, LineSeriesData} from './line';
import type {PointMarkerOptions} from './marker';
import type {PieSeries, PieSeriesData} from './pie';
import type {RadarSeries, RadarSeriesData} from './radar';
import type {SankeySeries, SankeySeriesData} from './sankey';
import type {ScatterSeries, ScatterSeriesData} from './scatter';
import type {TreemapSeries, TreemapSeriesData} from './treemap';
import type {WaterfallSeries, WaterfallSeriesData} from './waterfall';
import type {XRangeSeries, XRangeSeriesData} from './x-range';

export type ChartSeries<T = MeaningfulAny> =
    | ScatterSeries<T>
    | PieSeries<T>
    | BarXSeries<T>
    | BarYSeries<T>
    | LineSeries<T>
    | AreaSeries<T>
    | AreaRangeSeries<T>
    | TreemapSeries<T>
    | WaterfallSeries<T>
    | SankeySeries<T>
    | RadarSeries<T>
    | HeatmapSeries<T>
    | FunnelSeries<T>
    | XRangeSeries<T>;

export type ChartSeriesData<T = MeaningfulAny> =
    | ScatterSeriesData<T>
    | PieSeriesData<T>
    | BarXSeriesData<T>
    | BarYSeriesData<T>
    | LineSeriesData<T>
    | AreaSeriesData<T>
    | AreaRangeSeriesData<T>
    | TreemapSeriesData<T>
    | WaterfallSeriesData<T>
    | SankeySeriesData<T>
    | RadarSeriesData<T>
    | HeatmapSeriesData<T>
    | FunnelSeriesData<T>
    | XRangeSeriesData<T>;

export interface DataLabelRendererData<T = MeaningfulAny> {
    data: ChartSeriesData<T>;
}

export interface BasicHoverState {
    /**
     * Enable separate styles for the hovered series.
     * @default true
     */
    enabled?: boolean;
    /**
     * How much to brighten/darken the point on hover. Use positive to brighten, negative to darken.
     * The behavior of this property is dependent on the implementing color space ([more details](https://d3js.org/d3-color#color_brighter)).
     * For example in case of using rgb color you can use floating point number from `-5.0` to `5.0`.
     * Rgb color space is used by default.
     * @default 0.3
     */
    brightness?: number;
}

export interface BasicInactiveState {
    /**
     * Enable separate styles for the inactive series.
     * @default false for most series types; true for radar
     */
    enabled?: boolean;
    /**
     * Opacity of series elements (bars, data labels)
     * @default 0.5
     */
    opacity?: number;
}

export interface StackLabelsAggregationArgs<T = MeaningfulAny> {
    /**
     * Original participating points from visible series in the same stack, value axis and category or X.
     * Includes points on both sides of area gaps and real points isolated between nulls; excludes synthetic area points.
     */
    points: (BarXSeriesData<T> | BarYSeriesData<T> | AreaSeriesData<T>)[];
}

/**
 * Raw totals of visible stacked series. Participants in one stack and value axis must
 * resolve to identical mode, aggregation, style, format, padding and allowOverlap settings or validation fails.
 */
export interface StackLabelsOptions<T = MeaningfulAny> {
    /**
     * Include the visible series in stack totals. Series-level values override plugin options.
     * @default false
     */
    enabled?: boolean;
    /**
     * Control how points are grouped for each stack total.
     * - `'perSign'`: Calculate separate totals for positive and negative values.
     * - `'allSigns'`: Calculate one total from all participating values in the stack at each category or X.
     * @default 'perSign'
     */
    mode?: 'perSign' | 'allSigns';
    /**
     * Calculate the label value from the points grouped by `mode`.
     * Return a finite number. NaN and infinite results hide the label.
     * In `perSign` mode, a group of zero axis values has no separate label if its total is zero
     * and a participating series contributes a negative value to the same stack at that position.
     * Area totals include isolated real points. `allSigns` can anchor the label to a visible marker at a gap.
     * - `'sum'`: Sum raw values (`x` for bar-y, `y` for bar-x and area).
     * @default 'sum'
     */
    aggregation?: 'sum' | ((args: StackLabelsAggregationArgs<T>) => number);
    /** Format the aggregated value, including for percent stacks. Custom formatters receive `{value}`. */
    format?: ValueFormat;
    /** Text styles, merged with plugin defaults. */
    style?: Partial<BaseTextStyle>;
    /**
     * Distance from the stack boundary in pixels. Labels are kept inside the plot.
     * @default 5
     */
    padding?: number;
    /**
     * Allow totals to overlap other totals and labels from other series types.
     * @default false
     */
    allowOverlap?: boolean;
}

export interface ChartSeriesOptions<T = MeaningfulAny> {
    /** Individual data label for each point. */
    dataLabels?: {
        /** Enable or disable the data labels */
        enabled?: boolean;
        /** Callback function to render the data label */
        renderer?: (args: DataLabelRendererData) => SVGTextAttributes;
    };
    'bar-x'?: {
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
    'bar-y'?: {
        /**
         * Default opacity of the bar fill and border. Does not affect normal data labels.
         * Individual series and point opacity take precedence. Null resolves to 1.
         * @minimum 0
         * @maximum 1
         * @default 1
         */
        opacity?: number | null;
        /** Total labels for each visible stack, grouped by category and stackId. */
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
         * The width of the border surrounding each bar.
         * @default 0
         */
        borderWidth?: number;
        /**
         * The color of the border surrounding each bar.
         */
        borderColor?: string;
        /**
         * The corner radius of the border surrounding each bar.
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
             * Possible values are undefined to disable, "name" to sort by series name or "x"
             */
            key?: 'name' | 'x' | undefined;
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
    };
    pie?: {
        /** Options for the series states that provide additional styling information to the series. */
        states?: {
            hover?: BasicHoverState & {
                /** Options for the halo appearing outside the hovered slice */
                halo?: Halo;
            };
            inactive?: BasicInactiveState;
        };
    };
    scatter?: {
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
    line?: {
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
        /**
         * Options for line style
         * @default 'Solid'
         */
        dashStyle?: DashStyle;
        /**
         * Options for line cap style
         * @default 'round' when dashStyle is 'Solid', 'none' when dashStyle is not 'Solid'
         */
        linecap?: `${LineCap}`;
        /**
         * Defines the shape to be used at the corners of the line
         * @default 'round' when dashStyle is 'Solid', 'unset' when dashStyle is not 'Solid'
         */
        linejoin?: `${LineJoin}`;
        /** Default annotation settings for all line data points */
        annotation?: ChartAnnotationSeriesOptions;
    };
    area?: {
        /** Total labels on the outer stack boundary, grouped by X value, stackId and value axis. */
        stackLabels?: StackLabelsOptions<T>;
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
    /** Default appearance and interaction settings for area-range series. */
    'area-range'?: {
        /** Width of both boundary lines in pixels. @default 1 */
        lineWidth?: number;
        /** Default marker options for both boundaries of area-range points. */
        marker?: PointMarkerOptions;
        /** Styling of hovered and inactive bands. */
        states?: {
            hover?: BasicHoverState & {
                /** Marker appearance on both hovered boundaries. */
                marker?: PointMarkerOptions & {
                    /** Halo around each hovered boundary marker. Disabled by default. */
                    halo?: Halo;
                };
            };
            inactive?: BasicInactiveState;
        };
    };
    treemap?: {
        /** Options for the series states that provide additional styling information to the series. */
        states?: {
            hover?: BasicHoverState;
            inactive?: BasicInactiveState;
        };
    };
    waterfall?: {
        /**
         * The maximum allowed pixel width for a column.
         * This prevents the columns from becoming too wide when there is a small number of points in the chart.
         * @default 50
         */
        barMaxWidth?: number;
        /**
         * Padding between each bar as a fraction of the space allocated per bar.
         * @default 0.2
         */
        barPadding?: number;
        /** Options for the series states that provide additional styling information to the series. */
        states?: {
            hover?: BasicHoverState;
            inactive?: BasicInactiveState;
        };
    };
    radar?: {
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
        /** Options for the point markers of radar series */
        marker?: PointMarkerOptions;
    };
    heatmap?: {
        /** Options for the series states that provide additional styling information to the series. */
        states?: {
            hover?: BasicHoverState;
        };
        /**
         * The width of the border surrounding each cell.
         * @default 0
         */
        borderWidth?: number;
        /**
         * The color of the border surrounding each cell.
         */
        borderColor?: string;
    };
    funnel?: {
        /** Options for the series states that provide additional styling information to the series. */
        states?: {
            hover?: BasicHoverState;
        };
    };
    'x-range'?: {
        /**
         * Maximum interval height in pixels. The interval spans x0 to x1 on the X axis.
         * @minimum 1
         * @default 50
         */
        barMaxWidth?: number;
        /**
         * Vertical padding as a fraction of the space allocated to an interval.
         * Larger values make thinner intervals centered on the same Y coordinate.
         * @minimum 0
         * @maximum 1
         * @default 0.2
         */
        barPadding?: number;
        /**
         * The corner radius of the border surrounding each bar.
         * @default 0
         */
        borderRadius?: number;
        /**
         * The width of the border surrounding each bar.
         * @default 0
         */
        borderWidth?: number;
        /**
         * The color of the border surrounding each bar.
         */
        borderColor?: string;
        /**
         * The dash style of the border surrounding each bar.
         * @default 'Solid'
         */
        borderDashStyle?: DashStyle;
        /** Options for the series states that provide additional styling information to the series. */
        states?: {
            hover?: BasicHoverState;
            inactive?: BasicInactiveState;
        };
    };
}

export type ChartSeriesRangeSliderOptions = {
    /**
     * Enable or disable the visibility of this series in the Range Slider.
     * @default true
     */
    visible?: boolean;
};
