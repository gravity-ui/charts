import type {DashStyle, SERIES_TYPE} from '~core/constants';
import type {BaseSeries, BaseSeriesData, BaseSeriesLegend} from '~core/types/chart/base';
import type {RectLegendSymbolOptions} from '~core/types/chart/legend';
import type {BasicHoverState, BasicInactiveState} from '~core/types/chart/series';
import type {MeaningfulAny} from '~core/types/misc';

export interface XRangeSeriesData<T = MeaningfulAny> extends BaseSeriesData<T> {
    /**
     * The start value of the bar on the x-axis. Can be a numeric or timestamp value.
     */
    x0: number | string;
    /**
     * The end value of the bar on the x-axis. Can be a numeric or timestamp value.
     */
    x1: number | string;
    /**
     * The `y` value. Depending on the context it may represent:
     * - a category value (for `category` y axis). If string, it is the category itself. If number, it is the index in `yAxis[0].categories`.
     * - a numeric value (for `linear` y axis)
     */
    y?: string | number;
    /** Individual color for the bar. Overrides the series color. */
    color?: string;
    /** Label displayed inside the interval when data labels are enabled. */
    label?: string | number;
    /** Individual opacity for the bar. */
    opacity?: number;
}

export interface XRangeSeries<T = MeaningfulAny> extends BaseSeries {
    /** X-range series: horizontal intervals between start and end X values. */
    type: typeof SERIES_TYPE.XRange;
    data: XRangeSeriesData<T>[];
    /** The name of the series (used in legend, tooltip etc) */
    name: string;
    /** The main color of the series (hex, rgba) */
    color?: string;
    /** Individual opacity for the entire series. */
    opacity?: number | null;
    /**
     * Give this series its own row at each Y value. When disabled, intervals stay centered.
     * @default false
     */
    grouping?: boolean;
    /** With `grouping: true`, series with the same ID share a row and can overlap. */
    groupId?: string;
    /**
     * Vertical padding as a fraction of row height. Overrides `series.options['x-range'].barPadding`.
     * @minimum 0
     * @maximum 1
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
    /** Individual series legend options. Has higher priority than legend options in widget data */
    legend?: BaseSeriesLegend & {
        symbol?: RectLegendSymbolOptions;
    };
}

export type XRangeSeriesOptions = {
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
     * Total vertical padding around all rows as a fraction of category height.
     * @minimum 0
     * @maximum 1
     * @default 0.1
     */
    groupPadding?: number;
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

export interface TooltipDataChunkXRange<T = MeaningfulAny> {
    data: XRangeSeriesData<T>;
    series: XRangeSeries<T>;
}
