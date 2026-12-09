import type {SERIES_TYPE} from '~core/constants';
import type {BaseSeries, BaseSeriesData, BaseSeriesLegend} from '~core/types/chart/base';
import type {Halo} from '~core/types/chart/halo';
import type {RectLegendSymbolOptions} from '~core/types/chart/legend';
import type {PointMarkerOptions} from '~core/types/chart/marker';
import type {BasicHoverState, BasicInactiveState} from '~core/types/chart/series';
import type {MeaningfulAny} from '~core/types/misc';

export interface RadarSeriesData<T = MeaningfulAny> extends BaseSeriesData<T> {
    /** The value of the radar point. */
    value: number;
}

export interface RadarSeriesCategory {
    /** The categories for the radar chart. */
    key: string;
    /** Maximum value for current key. */
    maxValue?: number;
}

export type RadarMarkerSymbol = 'circle' | 'square';

export interface RadarMarkerOptions extends PointMarkerOptions {
    symbol?: RadarMarkerSymbol;
}

export interface RadarSeries<T = MeaningfulAny> extends BaseSeries {
    /** Radar series: values plotted on axes radiating from a common center. */
    type: typeof SERIES_TYPE.Radar;
    /**
     * Categories shared by all radar series. Specify a nonempty array on at least one radar series.
     * The first nonempty array is used, and data points follow its order.
     * Set each category's `maxValue` to fix its radial scale maximum.
     */
    categories?: RadarSeriesCategory[];
    data: RadarSeriesData<T>[];
    /** The name of the radar series. */
    name?: string;
    /** The color of the radar series. */
    color?: string;
    /**
     * The color of the border surrounding the radar area.
     * @default `--g-color-base-background` from @gravity-ui/uikit.
     */
    borderColor?: string;
    /**
     * The width of the border surrounding the radar area.
     * @default 1
     */
    borderWidth?: number;
    /**
     * The opacity of the radar area fill.
     * @default 0.5
     */
    fillOpacity?: number;
    /** Individual series legend options. Has higher priority than legend options in widget data */
    legend?: BaseSeriesLegend & {
        symbol?: RectLegendSymbolOptions;
    };
    /** Options for the point markers of line in radar series */
    marker?: RadarMarkerOptions;
}

export type RadarSeriesOptions = {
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

export interface TooltipDataChunkRadar<T = MeaningfulAny> {
    data: RadarSeriesData<T>;
    series: RadarSeries<T>;
    category?: RadarSeriesCategory;
    closest: boolean;
}
