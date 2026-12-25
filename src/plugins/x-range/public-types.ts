import type {DashStyle, SERIES_TYPE} from '~core/constants';
import type {BaseSeries, BaseSeriesData, BaseSeriesLegend} from '~core/types/chart/base';
import type {RectLegendSymbolOptions} from '~core/types/chart/legend';
import type {BasicHoverState, BasicInactiveState} from '~core/types/chart/series';
import type {MeaningfulAny} from '~core/types/misc';

export interface XRangeSeriesData<T = MeaningfulAny> extends BaseSeriesData<T> {
    /** Interval start on the X axis. Use milliseconds for datetime axes. */
    x0: number | string;
    /** Interval end on the X axis. Use milliseconds for datetime axes. */
    x1: number | string;
    /** Y coordinate, category name, or zero-based category index. */
    y?: string | number;
    /** Interval color. Overrides the series color. */
    color?: string;
    /** Value shown inside the interval when data labels are enabled. */
    label?: string | number;
    /** Interval opacity. Overrides the series opacity. */
    opacity?: number;
}

export interface XRangeSeries<T = MeaningfulAny> extends BaseSeries {
    /** Horizontal intervals from `x0` to `x1`. */
    type: typeof SERIES_TYPE.XRange;
    data: XRangeSeriesData<T>[];
    /** Series name in the legend and tooltip. */
    name: string;
    /** Default interval color. */
    color?: string;
    /** Default interval opacity. */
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
     * Interval corner radius in pixels.
     * @default 0
     */
    borderRadius?: number;
    /**
     * Border width in pixels.
     * @default 0
     */
    borderWidth?: number;
    /** Border color. */
    borderColor?: string;
    /**
     * Border dash style.
     * @default 'Solid'
     */
    borderDashStyle?: DashStyle;
    /** Overrides chart legend settings for this series. */
    legend?: BaseSeriesLegend & {
        symbol?: RectLegendSymbolOptions;
    };
}

export type XRangeSeriesOptions = {
    /**
     * Maximum interval height in pixels after padding.
     * @minimum 1
     * @default 50
     */
    barMaxWidth?: number;
    /**
     * Vertical padding as a fraction of row height. Larger values make intervals thinner.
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
     * Interval corner radius in pixels.
     * @default 0
     */
    borderRadius?: number;
    /**
     * Border width in pixels.
     * @default 0
     */
    borderWidth?: number;
    /** Border color. */
    borderColor?: string;
    /**
     * Border dash style.
     * @default 'Solid'
     */
    borderDashStyle?: DashStyle;
    /** Hover and inactive styles. */
    states?: {
        hover?: BasicHoverState;
        inactive?: BasicInactiveState;
    };
};

export interface TooltipDataChunkXRange<T = MeaningfulAny> {
    data: XRangeSeriesData<T>;
    series: XRangeSeries<T>;
}
