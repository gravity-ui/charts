import type {
    AreaSeries,
    AreaSeriesData,
    AreaSeriesOptions,
} from '../../../plugins/area/public-types';
import type {
    AreaRangeSeries,
    AreaRangeSeriesData,
    AreaRangeSeriesOptions,
} from '../../../plugins/area-range/public-types';
import type {
    BarXSeries,
    BarXSeriesData,
    BarXSeriesOptions,
} from '../../../plugins/bar-x/public-types';
import type {
    BarYSeries,
    BarYSeriesData,
    BarYSeriesOptions,
} from '../../../plugins/bar-y/public-types';
import type {
    FunnelSeries,
    FunnelSeriesData,
    FunnelSeriesOptions,
} from '../../../plugins/funnel/public-types';
import type {
    HeatmapSeries,
    HeatmapSeriesData,
    HeatmapSeriesOptions,
} from '../../../plugins/heatmap/public-types';
import type {
    LineSeries,
    LineSeriesData,
    LineSeriesOptions,
} from '../../../plugins/line/public-types';
import type {PieSeries, PieSeriesData, PieSeriesOptions} from '../../../plugins/pie/public-types';
import type {
    RadarSeries,
    RadarSeriesData,
    RadarSeriesOptions,
} from '../../../plugins/radar/public-types';
import type {SankeySeries, SankeySeriesData} from '../../../plugins/sankey/public-types';
import type {
    ScatterSeries,
    ScatterSeriesData,
    ScatterSeriesOptions,
} from '../../../plugins/scatter/public-types';
import type {
    TreemapSeries,
    TreemapSeriesData,
    TreemapSeriesOptions,
} from '../../../plugins/treemap/public-types';
import type {
    WaterfallSeries,
    WaterfallSeriesData,
    WaterfallSeriesOptions,
} from '../../../plugins/waterfall/public-types';
import type {
    XRangeSeries,
    XRangeSeriesData,
    XRangeSeriesOptions,
} from '../../../plugins/x-range/public-types';
import type {MeaningfulAny} from '../misc';
import type {SVGTextAttributes} from '../renderer';

export type {
    StackLabelsAggregationArgs,
    StackLabelsOptions,
} from '../../../plugins/stack-labels-types';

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
     * Opacity of inactive series elements, such as bars and data labels.
     * Set to `0` to make them fully transparent until the hover ends.
     * @default 0.5
     */
    opacity?: number;
}

export interface ChartSeriesOptions<T = MeaningfulAny> {
    /** Individual data label for each point. */
    dataLabels?: {
        /** Enable or disable the data labels */
        enabled?: boolean;
        /** Callback function to render the data label */
        renderer?: (args: DataLabelRendererData) => SVGTextAttributes;
    };
    'bar-x'?: BarXSeriesOptions<T>;
    'bar-y'?: BarYSeriesOptions<T>;
    pie?: PieSeriesOptions;
    scatter?: ScatterSeriesOptions;
    line?: LineSeriesOptions;
    area?: AreaSeriesOptions<T>;
    /** Default appearance and interaction settings for area-range series. */
    'area-range'?: AreaRangeSeriesOptions;
    treemap?: TreemapSeriesOptions;
    waterfall?: WaterfallSeriesOptions;
    radar?: RadarSeriesOptions;
    heatmap?: HeatmapSeriesOptions;
    funnel?: FunnelSeriesOptions;
    'x-range'?: XRangeSeriesOptions;
}

export type ChartSeriesRangeSliderOptions = {
    /**
     * Enable or disable the visibility of this series in the Range Slider.
     * @default true
     */
    visible?: boolean;
};
