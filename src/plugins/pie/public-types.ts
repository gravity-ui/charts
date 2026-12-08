import type {BaseType} from 'd3-selection';

import type {SERIES_TYPE} from '~core/constants';
import type {
    BaseDataLabels,
    BaseSeries,
    BaseSeriesData,
    BaseSeriesLegend,
    CustomFormatContext,
    PercentageFormatContext,
    ValueFormat,
} from '~core/types/chart/base';
import type {Halo} from '~core/types/chart/halo';
import type {ChartLegendItem, RectLegendSymbolOptions} from '~core/types/chart/legend';
import type {BasicHoverState, BasicInactiveState} from '~core/types/chart/series';
import type {MeaningfulAny} from '~core/types/misc';

export interface PieSeriesData<T = MeaningfulAny> extends BaseSeriesData<T> {
    /** The value of the pie segment. */
    value: number | null;
    /** The name of the pie segment (used in legend, tooltip etc). */
    name: string;
    /** Initial visibility of the pie segment. */
    visible?: boolean;
    /** Initial data label of the pie segment. If not specified, the value is used. */
    label?: string;
    /** Individual opacity for the pie segment. */
    opacity?: number;
    /** The individual radius of the pie segment. The default value is series.radius */
    radius?: string | number;
    /** Individual series legend options. Has higher priority than legend options in series data */
    legend?: BaseSeriesLegend & {
        symbol?: RectLegendSymbolOptions;
    };
}

export type ConnectorShape = 'straight-line' | 'polyline';
export type ConnectorCurve = 'linear' | 'basic';

export interface PieFormatContext<T = MeaningfulAny>
    extends CustomFormatContext, PercentageFormatContext {
    name?: string;
    data?: PieSeriesData<T>;
}

export type PieValueFormat<T = MeaningfulAny> = ValueFormat<PieFormatContext<T>>;

export interface PieSeries<T = MeaningfulAny> extends BaseSeries {
    /** Pie series: slices showing each value's share of a whole. */
    type: typeof SERIES_TYPE.Pie;
    data: PieSeriesData<T>[];
    /**
     * The color of the border surrounding each segment.
     * @default `--g-color-base-background` from @gravity-ui/uikit.
     */
    borderColor?: string;
    /**
     * The width of the border surrounding each segment.
     * @default 1
     */
    borderWidth?: number;
    /**
     * The corner radius of the border surrounding each segment.
     * @default 0
     */
    borderRadius?: number;
    /** The center of the pie chart relative to the chart area. */
    center?: [string | number | null, string | number | null];
    /**
     * The inner radius of the pie.
     * @default 0
     */
    innerRadius?: string | number;
    /** The radius of the pie relative to the chart area. The default behaviour is to scale to the chart area. */
    radius?: string | number;
    /**
     * The minimum allowable radius of the pie.
     *
     * If specified as a percentage, the base for calculation is the height or width of the chart (the minimum value is taken) minus the halo effect.
     *
     * If not specified, the minimum radius is calculated as 30% of the height or width of the chart (the minimum value is taken) minus the halo effect.
     */
    minRadius?: string | number;
    dataLabels?: Omit<BaseDataLabels, 'format'> & {
        /** Formatting settings for labels. Custom formatters receive the visible slice percentage. */
        format?: PieValueFormat<T>;
        /**
         * The distance of the data label from the pie's edge.
         * @default 30
         */
        distance?: number;
        /**
         * The distance from the data label to the connector.
         * @default 5
         */
        connectorPadding?: number;
        /**
         * The method that is used to generate the connector path.
         * @default 'polyline'
         */
        connectorShape?: ConnectorShape;
        /**
         * How to interpolate between two-dimensional [x, y] points for a connector.
         * Works only if connectorShape equals to 'polyline'
         * @default 'basic'
         */
        connectorCurve?: ConnectorCurve;
    };
    tooltip?: Omit<NonNullable<BaseSeries['tooltip']>, 'valueFormat'> & {
        /** Formatting settings for tooltip values. Custom formatters receive the visible slice percentage. */
        valueFormat?: PieValueFormat<T>;
    };
    /** Individual series legend options. Has higher priority than legend options in chart data */
    legend?: ChartLegendItem & {
        symbol?: RectLegendSymbolOptions;
    };
    /**
     * Function for adding custom svg nodes for a series
     * @returns BaseType
     */
    renderCustomShape?: (args: {series: {innerRadius: number}}) => BaseType | Promise<BaseType>;
    /**
     * Specifies how null or undefined values should be handled in the series.
     *
     * - `'zero'`: Treat null values as zero
     * - `'skip'`: Omit segments with null values (don't render them)
     * @default 'skip'
     */
    nullMode?: 'zero' | 'skip';
}

export type PieSeriesOptions = {
    /** Options for the series states that provide additional styling information to the series. */
    states?: {
        hover?: BasicHoverState & {
            /** Options for the halo appearing outside the hovered slice */
            halo?: Halo;
        };
        inactive?: BasicInactiveState;
    };
};

export interface TooltipDataChunkPie<T = MeaningfulAny> {
    data: PieSeriesData<T>;
    /** Slice share among currently visible segments, in the range 0..1. May be absent in manually supplied chunks. */
    percentage?: number;
    series: {
        type: PieSeries['type'];
        id: string;
        name: string;
        tooltip?: PieSeries<T>['tooltip'];
    };
}
