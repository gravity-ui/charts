import type {SERIES_TYPE} from '~core/constants';
import type {BaseSeries, BaseSeriesData, BaseSeriesLegend} from '~core/types/chart/base';
import type {SeriesColor} from '~core/types/chart/gradient';
import type {Halo} from '~core/types/chart/halo';
import type {RectLegendSymbolOptions} from '~core/types/chart/legend';
import type {PointMarkerOptions} from '~core/types/chart/marker';
import type {
    BasicHoverState,
    BasicInactiveState,
    ChartSeriesRangeSliderOptions,
} from '~core/types/chart/series';
import type {MeaningfulAny} from '~core/types/misc';

import type {AreaMarkerOptions, AreaSeriesData} from '../area/public-types';

export interface AreaRangeSeriesData<T = MeaningfulAny> extends BaseSeriesData<T> {
    /** Numeric X value, timestamp, category name, or category index, depending on the X-axis type. */
    x?: string | number;
    /** Lower Y boundary. Must not exceed y1. A null boundary makes the whole point incomplete. */
    y0: number | null;
    /** Upper Y boundary. Must not be less than y0. A null boundary makes the whole point incomplete. */
    y1: number | null;
    /** Optional label formatted with dataLabels.format. Otherwise both boundaries are formatted separately. */
    label?: string | number;
    /** Marker color and normal-state visibility for both boundaries of this point. */
    marker?: AreaSeriesData<T>['marker'];
}

/** A band between two Y values at each X position. Incomplete points do not contribute to the Y domain. */
export interface AreaRangeSeries<T = MeaningfulAny> extends BaseSeries<T> {
    /** Area range series: a filled band between lower and upper Y values. */
    type: typeof SERIES_TYPE.AreaRange;
    data: AreaRangeSeriesData<T>[];
    /** Series name used in the legend and tooltip. */
    name: string;
    /** Solid or gradient boundary color, also used for the fill unless fillColor is provided. */
    color?: SeriesColor;
    /** Optional solid or gradient fill override. Defaults to color. */
    fillColor?: SeriesColor;
    /** Fill opacity. @default 0.75 */
    opacity?: number;
    /** Width of both boundary lines in pixels. @default 1 */
    lineWidth?: number;
    /** Marker options for both boundaries. Normal markers are hidden by default. */
    marker?: AreaMarkerOptions;
    /** Per-series legend settings, overriding chart-level settings. */
    legend?: BaseSeriesLegend & {
        symbol?: RectLegendSymbolOptions;
    };
    /** Index of the series Y axis. @default 0 */
    yAxis?: number;
    /**
     * Incomplete points create gaps with 'skip'; 'connect' joins the surrounding complete points.
     * @default 'skip'
     */
    nullMode?: 'connect' | 'skip';
    /** Visibility and appearance of this series in the range slider. */
    rangeSlider?: ChartSeriesRangeSliderOptions;
}

export type AreaRangeSeriesOptions = {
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

export interface TooltipDataChunkAreaRange<T = MeaningfulAny> {
    data: AreaRangeSeriesData<T>;
    color?: string;
    series: {
        type: AreaRangeSeries['type'];
        /** Assigned Y axis index; defaults to 0. */
        yAxis?: AreaRangeSeries['yAxis'];
        id: string;
        name: string;
        tooltip?: BaseSeries['tooltip'];
    };
}
