import type {SERIES_TYPE} from '~core/constants';
import type {BaseDataLabels, BaseSeries, BaseSeriesData, ValueFormat} from '~core/types/chart/base';
import type {ChartLegendItem, RectLegendSymbolOptions} from '~core/types/chart/legend';
import type {BasicHoverState, BasicInactiveState} from '~core/types/chart/series';
import type {MeaningfulAny} from '~core/types/misc';

import type {BarSeriesDataLabelPlacementOptions} from '../bar-data-labels';

export interface WaterfallSeriesData<T = MeaningfulAny> extends BaseSeriesData<T> {
    /**
     * The `x` value. Depending on the context , it may represents:
     * - numeric value (for `linear` x axis)
     * - timestamp value (for `datetime` x axis)
     * - x axis category value (for `category` x axis). If the type is a string, then it is a category value itself. If the type is a number, then it is the index of an element in the array of categories described in `xAxis.categories`
     */
    x?: string | number;
    /** Signed change in the balance. Subtotals and totals calculate their own value. */
    y?: number | null;
    /** Data label text. Defaults to the change in y or the computed balance for a subtotal or total. */
    label?: string | number;
    /** Individual opacity for the point. */
    opacity?: number;
    /**
     * How the point contributes to the running balance.
     * - `'change'`: Add the signed y value to the balance.
     * - `'subtotal'`: Show the current balance from zero, ignoring y.
     * - `'total'`: Show the current balance from zero. A null y follows the series nullMode.
     */
    role?: 'change' | 'subtotal' | 'total';
    /**
     * Marks a total when role is omitted. If both fields are set, they must agree.
     * @deprecated Replace `total: true` with `role: 'total'`. For `total: false`, omit the flag or use `role: 'change'`.
     */
    total?: boolean;
}

export interface WaterfallSeries<T = MeaningfulAny> extends BaseSeries {
    /**
     * Waterfall bars show successive changes in a running balance.
     * A chart supports at most one waterfall series.
     */
    type: typeof SERIES_TYPE.Waterfall;
    data: WaterfallSeriesData<T>[];
    /** The name of the series (used in legend, tooltip etc). */
    name: string;
    /** Color of total columns. Defaults to the series palette color. */
    color?: string;
    /** Color of positive changes. Defaults to the positive waterfall palette color. */
    positiveColor?: string;
    /** Color of negative changes. Defaults to the negative waterfall palette color. */
    negativeColor?: string;
    dataLabels?: BaseDataLabels & {
        /**
         * Positions to try in order. Labels default to outside the value end.
         * A candidate must fit entirely within the plot. Inside candidates must also fit
         * within the visible column, with `padding` at both ends along the Y axis.
         *
         * - `'auto'`: Try `outside`, then `inside-end`.
         */
        placement?: BarSeriesDataLabelPlacementOptions['placement'];
        /**
         * What to do when none of the configured positions fits. Only applies when `placement` is set.
         * @default 'show'
         */
        placementFallback?: BarSeriesDataLabelPlacementOptions['placementFallback'];
    };
    /** Individual series legend options. Has higher priority than legend options in widget data. */
    legend?: ChartLegendItem & {
        symbol?: RectLegendSymbolOptions;
        /** The legend item text for positive, negative values and totals. */
        itemText?: {
            /** The legend item text for positive values. */
            positive?: string;
            /** The legend item text for negative values. */
            negative?: string;
            /** The legend item text for totals. */
            totals?: string;
        };
    };
    /** Shared presentation for points with role `'subtotal'`. */
    subtotal?: {
        /** Name used in the legend and tooltip. Defaults to `Subtotal`. */
        name?: string;
        /** Column and legend color. Defaults to the resolved total color. */
        color?: string;
        /** Override the legend text or hide the entry while keeping the columns visible. */
        legend?: {
            /**
             * Show the subtotal entry when the series legend is enabled.
             * @default true
             */
            enabled?: boolean;
            /** Label for the subtotal legend entry. Defaults to the resolved `subtotal.name`. */
            itemText?: string;
        };
        /** Tooltip settings for subtotal points. */
        tooltip?: {
            /** Show subtotal points in the tooltip. Defaults to `series.tooltip.enabled`. */
            enabled?: boolean;
            /** Format the subtotal balance in the tooltip. Defaults to `series.tooltip.valueFormat`. */
            valueFormat?: ValueFormat;
        };
        /** Data label settings for subtotal points. */
        dataLabels?: {
            /** Show data labels for subtotal points. Defaults to `series.dataLabels.enabled`. */
            enabled?: boolean;
            /** Format the subtotal balance in data labels. Defaults to `series.dataLabels.format`. */
            format?: ValueFormat;
        };
    };
    /** Lines connecting adjacent waterfall bars. */
    connectors?: {
        /**
         * Whether to display connector lines between bars.
         * @default true
         */
        enabled?: boolean;
    };
    /**
     * Defines how to handle null values in the data.
     *
     * - `'zero'`: Treat null values as zero
     * - `'skip'`: Omit change and total points with null values. Subtotals still show the running balance.
     * @default 'skip'
     */
    nullMode?: 'zero' | 'skip';
}

export type WaterfallSeriesOptions = {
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

export interface TooltipDataChunkWaterfall<T = MeaningfulAny> {
    data: WaterfallSeriesData<T>;
    series: WaterfallSeries<T>;
    /** Running balance after this point. This is the displayed value for subtotal and total points. */
    subTotal?: number;
}
