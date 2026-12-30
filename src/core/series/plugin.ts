import type {Dispatch} from 'd3-dispatch';
import type {ScaleOrdinal} from 'd3-scale';

import type {
    ChartInteractionItem,
    ChartInteractionSeries,
    ChartNumberFormat,
    ChartSeries,
    ChartXAxis,
    ChartYAxis,
    CustomFormatContext,
    TooltipDataChunk,
    TooltipRowCellItem,
    ValueFormat,
} from '~core/types';

import type {PreparedXAxis, PreparedYAxis} from '../axes/types';
import type {ZoomType} from '../constants';
import type {PreparedSplit} from '../layout/split-types';
import type {AxisPaddingPoint, MeasureBoundsArgs} from '../scales/axis-padding';
import type {ChartScale} from '../scales/types';
import type {HoverHandler} from '../shapes/hover-state';
import type {SeriesShapeData, SeriesShapeGroup, ShapeLabels, SvgLabel} from '../shapes/types';
import type {InteractionElement, InteractionElementsArgs} from '../utils/chart-interaction';
import type {FontResolver} from '../utils/font';
import type {GradientGeometry} from '../utils/gradient-reference';
import type {NearestCandidate, PrepareNearestDataArgs} from '../utils/nearest-point';
import type {GetTooltipDataFn} from '../utils/tooltip-helpers';
import type {FilterSeriesDataArgs, SeriesDataSelection} from '../zoom/filter-data';
import type {ZoomState} from '../zoom/types';

import type {AxisDomainValue, SeriesAxes} from './axis-contract';
import type {BasePreparedSeries, PreparedLegendOptions, PreparedSeries} from './types';

export type {AxisDomainValue, DomainAxis, DomainViewport, GetAxisDataArgs} from './axis-contract';

export interface SeriesPlugin<TTypes extends SeriesPluginTypes = SeriesPluginTypes> {
    /** Unique series type identifier, also used for CSS class generation. */
    type: TTypes['raw']['type'];
    series: SeriesPluginSeries<TTypes>;
    /** true enables scalar X/Y axes; omit or use false for series without axes. */
    axes?: boolean | SeriesAxes<TTypes['raw'] | TTypes['prepared']>;
    /** Pixel extents relative to anchors on the initial scales. Core fits free continuous axes. */
    measureBounds?: (
        args: MeasureBoundsArgs<TTypes['prepared'], PluginOptions<TTypes>>,
    ) => AxisPaddingPoint[];
    colorScale?: SeriesPluginColorScale<TTypes>;
    layers: SeriesPluginLayers<TTypes>;
    zoom?: SeriesPluginZoomOptions<TTypes['prepared']>;
    interaction?: SeriesPluginInteraction<
        TTypes['shape'],
        PluginRenderData<TTypes>,
        PluginInteraction<TTypes>,
        PluginChunk<TTypes>
    >;
    tooltip?: SeriesPluginTooltip<
        TTypes['shape'],
        PluginChunk<TTypes>,
        PluginDisplayChunk<TTypes>,
        TTypes['raw'] | TTypes['prepared'],
        PluginFormatContext<TTypes>
    >;
}

export interface GetLayerKeyArgs<TSeries> {
    series: TSeries;
    /** Core-provided key for this occurrence: type/index for raw input, id for prepared input. */
    seriesKey: string;
}

export interface GetClipModeArgs {
    isRangeSlider: boolean;
    yAxis: readonly Pick<ChartYAxis, 'min' | 'max'>[];
    zoomState?: Readonly<Partial<ZoomState>>;
}

export type SeriesClipMode = 'bounds' | 'horizontal' | false;

export interface PluginSeries {
    type: string;
    data: unknown[];
}

export type RawSeriesPeer = ChartSeries | PluginSeries;
export type PreparedSeriesPeer = PreparedSeries | (BasePreparedSeries & {type: string});

export interface PluginTooltipChunk<TType extends string = string> {
    data: unknown;
    series: ChartInteractionSeries<TType>;
}

export interface PrepareSeriesArgs<T = PluginSeries, TOptions = object> {
    series: T[];
    /** Raw user options; preparation resolves its fallbacks from the plugin's own defaults. */
    seriesOptions?: TOptions;
    legend: PreparedLegendOptions;
    colorScale: ScaleOrdinal<string, string>;
    colors: string[];
    xAxis?: ChartXAxis | null;
    yAxis?: ChartYAxis[];
    /**
     * Default language for additional number formats without their own `lang`.
     * Core already applies it to `dataLabels.format` and `tooltip.valueFormat`.
     */
    chartNumberFormat?: ChartNumberFormat;
}

export interface PrepareShapeDataArgs<
    TSeries = BasePreparedSeries & {type: string},
    TOptions = object,
> {
    /** Visible members of this layer, in config order. Core prepares upper layers first. */
    series: TSeries[];
    /** Plot-relative pixels. Core skips main shape preparation when either dimension is nonpositive. */
    boundsWidth: number;
    boundsHeight: number;
    /** Plugin defaults merged with user series.options; the type conservatively describes its config. */
    seriesOptions: TOptions;
    /** Absent on charts without Cartesian axes; axis-free plugins can ignore these inputs. */
    xAxis?: PreparedXAxis | null;
    yAxis?: PreparedYAxis[];
    xScale?: ChartScale;
    /** Indexed like yAxis. Use the series' Y-axis index (0 by default), not its layer index. */
    yScale?: (ChartScale | undefined)[];
    /** Y scales are split-local: add plots[yAxis[index].plotIndex].top once for main-plot coordinates. */
    split?: PreparedSplit;
    isOutsideBounds?: (x: number, y: number) => boolean;
    /** Resolves label fonts in the current chart's SVG. */
    resolveFont?: FontResolver;
    isRangeSlider?: boolean;
    /** Label layouts from layers prepared above this one, used for collision checks. */
    otherLayers?: ShapeLabels[];
    /**
     * All visible prepared series, including other types and layers. Use isSeriesOfType before
     * accessing plugin-specific data. Every layer receives the same list in preparation order.
     */
    allSeries?: readonly (PreparedSeriesPeer | TSeries)[];
    /**
     * Default language for number formats read at shape time, such as stack labels from
     * `seriesOptions`. Prepared series already have their formats resolved.
     */
    chartNumberFormat?: ChartNumberFormat;
}

export type LayerRenderData<TShape extends object = object> =
    | (SeriesShapeData & TShape)[]
    | SeriesShapeGroup<TShape>;

export interface PrepareShapeDataResult<TRenderData extends LayerRenderData = LayerRenderData> {
    /**
     * Core sends the shape entries (or a group's shapes) to tooltip and nearest-point hooks.
     * A group can also supply shared labels and markers.
     */
    renderData: TRenderData;
    /** Reuse projected paint geometry as the full-series reference when the view is unfiltered. */
    gradientGeometry?: GradientGeometry[];
    /** Labels belonging to the whole plugin layer, independent of any one series. */
    svgLabels?: SvgLabel[];
}

export interface GetTooltipValueArgs<TTooltipChunk = PluginTooltipChunk> {
    item: TTooltipChunk;
    xAxis?: ChartXAxis | null;
    /** Y axis assigned to this item's series (defaults to axis 0). */
    yAxis?: ChartYAxis;
}

export interface SeriesPluginZoomOptions<TSeries = PluginSeries> {
    /** Supported brush directions. */
    types: ZoomType[];
    /** Preferred direction when chart.zoom.type is omitted. */
    defaultType?: ZoomType;
    /** Omit for scalar point filtering; return original points separately from retained shape anchors. */
    filterData?: (
        args: FilterSeriesDataArgs<TSeries>,
    ) => SeriesDataSelection<TSeries extends {data: readonly (infer TPoint)[]} ? TPoint : never>;
}

export interface RenderLayerElements {
    /** SVG container for series geometry, such as lines, areas, bars, and sectors. */
    plot: SVGGElement;
    /** SVG container for labels above the layer's shapes and markers, clipped like `plot`. */
    labelsPlot: SVGGElement;
    /** Share the resolved hover state with HTML labels and markers. Pass `null` when hover ends. */
    onHoverStateChange?: HoverHandler;
}

export interface RenderShapesArgs<
    TRenderData extends LayerRenderData = LayerRenderData,
    TOptions = object,
> extends RenderLayerElements {
    /** Prepared geometry and shared shape output from layers.prepareData. */
    renderData: TRenderData;
    svgLabels?: SvgLabel[];
    seriesOptions: TOptions;
    boundsWidth: number;
    boundsHeight: number;
    /** Existing hover-shape events drive hover styling; namespace listeners and remove them in cleanup. */
    dispatcher?: Dispatch<object>;
    /** Register asynchronous DOM work during layers.render; synchronous renderers can omit this. */
    registerCompletion?: (completion: Promise<void>) => void;
    /** Aborted when this preparation is superseded or its owner unmounts. */
    signal?: AbortSignal;
}

export interface ValidateSeriesArgs<T = PluginSeries, TOptions = object> {
    /** The series being validated. */
    series: T;
    /** All raw series in the chart. Use isSeriesOfType for collection-level checks. */
    allSeries: readonly (RawSeriesPeer | T)[];
    seriesOptions?: TOptions;
    xAxis?: ChartXAxis;
    yAxis?: ChartYAxis[];
    /** The chart's number format, to compare number formats with the language they render in. */
    chartNumberFormat?: ChartNumberFormat;
}

/** Plugin-owned pipeline types. Only raw data, prepared data and geometry are mandatory. */
export interface SeriesPluginTypes {
    raw: PluginSeries;
    prepared: BasePreparedSeries & {type: string};
    shape: object;
    /** The plugin's series.options namespace, keyed by its series type. */
    options?: object;
    /** Use a group when shapes share rendering metadata, labels or markers. */
    shapeGroup?: SeriesShapeGroup<object>;
    tooltipChunk?: PluginTooltipChunk;
    formatContext?: CustomFormatContext;
    interaction?: ChartInteractionItem;
}

type PluginTypeValue<T, K extends PropertyKey, Fallback> = T extends {[P in K]: infer V}
    ? V
    : Fallback;
export type PluginOptions<T extends SeriesPluginTypes> = T extends {options: infer O extends object}
    ? Partial<Pick<O, T['raw']['type'] & keyof O>>
    : object;
type PluginRenderData<T extends SeriesPluginTypes> = T extends {shapeGroup: infer TGroup}
    ? [] | (TGroup & SeriesShapeGroup<T['shape']>)
    : (SeriesShapeData & T['shape'])[];
export type PublicPluginChunk<T extends SeriesPluginTypes> = T extends {
    tooltipChunk: PluginTooltipChunk;
}
    ? T['tooltipChunk']
    : {data: T['raw']['data'][number]; series: T['prepared']};
type PluginChunk<T extends SeriesPluginTypes> = PublicPluginChunk<T> &
    PluginTooltipChunk<T['raw']['type']> & {series: T['prepared']};

// ChartTooltipContent also accepts callers' chunks with minimal series metadata.
type PluginDisplayChunk<T extends SeriesPluginTypes> =
    | PluginChunk<T>
    | (T['raw']['type'] extends ChartSeries['type']
          ? Extract<TooltipDataChunk, {series: {type: T['raw']['type']}}>
          : PublicPluginChunk<T>);
type PluginInteraction<T extends SeriesPluginTypes> = PluginTypeValue<
    T,
    'interaction',
    ChartInteractionItem<T['raw']['data'][number] & object, T['raw']['type']>
> &
    ChartInteractionItem;
type PluginFormatContext<T> = PluginTypeValue<T, 'formatContext', CustomFormatContext> &
    CustomFormatContext;

export interface SeriesPluginSeries<TTypes extends SeriesPluginTypes = SeriesPluginTypes> {
    /** Defaults for this plugin's namespace in series.options; user options are merged over them. */
    optionsDefaults?: PluginOptions<TTypes>[Extract<
        TTypes['raw']['type'],
        keyof PluginOptions<TTypes>
    >];

    /**
     * Validates type-specific series config. Called once per series by `validateData`.
     * Should throw a `ChartError` on invalid input. Omit for types that need no validation.
     */
    validate?: (args: ValidateSeriesArgs<TTypes['raw'], PluginOptions<TTypes>>) => void;

    /**
     * Transforms raw config into prepared series with complete core metadata, even if legend is disabled.
     * Use chart-unique IDs across all layers. Preserve explicit IDs and generate IDs independently
     * of layer-local indices.
     */
    prepare: (
        args: PrepareSeriesArgs<TTypes['raw'], PluginOptions<TTypes>>,
    ) =>
        | (TTypes['prepared'] & {type: TTypes['raw']['type']})[]
        | Promise<(TTypes['prepared'] & {type: TTypes['raw']['type']})[]>;
}

export interface SeriesPluginColorScale<TTypes extends SeriesPluginTypes = SeriesPluginTypes> {
    /**
     * Returns the raw point value used for the color-scale domain.
     * `getDomainForContinuousColorScale` coerces the result to a number and builds the `[min, max]`
     * domain from it, over the raw series data (before shape data is prepared).
     * Return undefined for points that do not contribute a color value.
     * Omit colorScale for types without value-based coloring (e.g. treemap, sankey, radar).
     */
    getValue: (data: TTypes['raw']['data'][number]) => number | string | null | undefined;
}

export interface SeriesPluginLayers<
    TTypes extends SeriesPluginTypes = SeriesPluginTypes,
    TRenderData extends LayerRenderData = PluginRenderData<TTypes>,
> {
    /**
     * Equal keys share a layer within this series type. Keep keys stable across renders.
     * By default, all series of this type share one layer.
     * Return seriesKey for an independent layer.
     * Core preserves member order and orders layers by their first occurrence.
     * TODO: Support line1 / [bar1.1 + bar1.2 stack] / line2 / bar2 by separating shared bar
     * geometry from render-layer partitioning, retaining source order, and defining placement
     * for groups whose members straddle other layers. Built-in bars still use one layer per type.
     */
    getKey?: (args: GetLayerKeyArgs<TTypes['raw'] | TTypes['prepared']>) => string;

    /**
     * Shape-group clipping: plot bounds by default, an expanded vertical region, or no clipping.
     * Does not control the separate marker, annotation, and HTML-label layers.
     */
    getClipMode?(args: GetClipModeArgs): SeriesClipMode;

    /**
     * Prepares a visible render layer after scales/padding. Called again for layout/data changes and
     * range-slider previews; use isRangeSlider to omit main-chart-only content. Do not rely on call counts.
     * All projection and lookup positions use main-plot pixels. getXValue/getYValue in shapes/utils
     * handle scalar/category coordinates; add the assigned split plot's top to projected Y.
     */
    prepareData: (
        args: PrepareShapeDataArgs<TTypes['prepared'], PluginOptions<TTypes>>,
    ) => PrepareShapeDataResult<TRenderData> | Promise<PrepareShapeDataResult<TRenderData>>;

    /**
     * Full-series geometry for paints anchored before visible-range filtering. This can run separately
     * from main-layer preparation and be cached across viewport changes. Omit for solid paints.
     */
    prepareGradientGeometry?: (
        args: PrepareShapeDataArgs<TTypes['prepared'], PluginOptions<TTypes>>,
    ) => GradientGeometry[] | Promise<GradientGeometry[]>;

    /**
     * Renders into the supplied layer containers after preparation. Core calls cleanup before reusing
     * a container or unmounting. Keep synchronous geometry ready on return; register delayed work and
     * respect signal so stale work cannot write into a newer render. Core owns click/query listeners.
     */
    render: (args: RenderShapesArgs<TRenderData, PluginOptions<TTypes>>) => (() => void) | void;
}

export interface SeriesPluginInteraction<
    TShape = object,
    TRenderData extends LayerRenderData = LayerRenderData,
    TItem extends ChartInteractionItem = ChartInteractionItem,
    TChunk = PluginTooltipChunk,
> {
    /** All eligible reference positions, without tooltip filtering or per-plugin selection. */
    prepareNearestData: (
        args: PrepareNearestDataArgs<NoInfer<TShape>>,
    ) => NearestCandidate<TItem>[];

    /** Enumerates series geometry and data, excluding labels, halos and connectors. */
    getTargetElements: (args: InteractionElementsArgs<TRenderData>) => InteractionElement<TItem>[];

    /** Converts a selection containing multiple data parts into its public item. */
    getClosestItem?: (item: TChunk) => TItem;
}

export interface SeriesPluginTooltip<
    TShape,
    TPreparedChunk extends {data: unknown; series: object},
    TDisplayChunk extends {data: unknown; series: object},
    THeaderSeries,
    TFormatContext extends CustomFormatContext = CustomFormatContext,
> {
    /**
     * Returns tooltip data for a given pointer position and prepared series.
     * Return either selected chunks or X-aligned lookup points, never both. Multiple
     * chunks/rows are supported within the selected strategy; core does not deduplicate them.
     * When `measureDistance` is `true`, the `closest` chunk and every lookup point must set
     * `distance`: the pixel distance from the pointer to the drawn shape of its series, `0`
     * when the pointer is inside it. In mixed charts only the `closest` chunk with the
     * smallest distance stays `closest`. When `measureDistance` is `false`, the distance
     * is not compared: skip measuring it unless the plugin needs the measurement to pick its
     * own candidate (scatter does); a constant `0` of hit-test plugins is fine.
     */
    prepareData: GetTooltipDataFn<NoInfer<TShape>, TPreparedChunk>;

    /**
     * Unformatted value used by built-in sorting and totals. Resolve category indices to names.
     * Omit to use the point's scalar value, or its Y value for axis-based points.
     */
    getValue?: (args: GetTooltipValueArgs<TDisplayChunk>) => AxisDomainValue;

    /** Omit for series without a tooltip header. */
    header?: SeriesPluginTooltipHeader<TDisplayChunk, THeaderSeries>;

    /**
     * Returns series-specific fields passed to a custom tooltip value formatter.
     * The shared tooltip renderer supplies `value`; plugins own all other context.
     */
    getValueFormatContext?: (chunk: TDisplayChunk) => Omit<TFormatContext, 'value'>;

    /**
     * Default tooltip row definitions for each data chunk.
     *
     * - Static array: every chunk renders the same set of rows.
     * - Function: called per chunk, allowing conditional extra rows
     *   (e.g. waterfall adds a "Subtotal" row for non-total bars).
     *
     * Each entry maps to one rendered `<tr>`. Explicit `tooltip.rows` replaces this list.
     */
    rows:
        | ReadonlyArray<TooltipRowDef<TDisplayChunk>>
        | ((chunk: TDisplayChunk) => ReadonlyArray<TooltipRowDef<TDisplayChunk>>);
}

type DataPoint<TData> = TData extends readonly (infer TPoint)[] ? TPoint : TData;
type SeriesDataPoint<TSeries> = TSeries extends {data: infer TData} ? DataPoint<TData> : undefined;

interface TooltipHeaderOptions<TSeries> {
    /** Visibility override for a point's group, called with raw config or prepared data. */
    getPointGroupEnabled?: (args: {
        data: SeriesDataPoint<TSeries>;
        series: TSeries;
    }) => boolean | undefined;
    /** Require an explicit headerFormat before displaying this header. Defaults to false. */
    requiresFormat?: boolean;
    /** Higher priorities win. Ties prefer the closest chunk, then the first. Defaults to 0. */
    priority?: number;
}

interface AxisHeaderItem<TChunk extends {data: unknown; series: object}, TSeries> {
    series: TSeries | TChunk['series'];
    data: SeriesDataPoint<TSeries> | TChunk['data'];
}

export type SeriesPluginTooltipHeader<
    TChunk extends {data: unknown; series: object},
    TSeries,
> = TooltipHeaderOptions<TSeries> &
    (
        | {
              axis: 'x' | 'y';
              /** Resolve the same coordinate for raw points, prepared points and tooltip rows. */
              getValue: (
                  args: GetTooltipValueArgs<AxisHeaderItem<TChunk, TSeries>>,
              ) => AxisDomainValue;
          }
        | {
              axis?: never;
              getValue: (args: GetTooltipValueArgs<TChunk>) => AxisDomainValue;
          }
    );

export interface PluginTooltipRowCell<TTooltipChunk = TooltipDataChunk> extends Omit<
    TooltipRowCellItem,
    'source'
> {
    source: string | ((args: {item: TTooltipChunk}) => unknown);
    /**
     * Formats a plugin cell once using the resolved value format; not part of public tooltip.rows.
     * `format` already carries the chart's language.
     */
    formatValue?: (args: {item: TTooltipChunk; value: unknown; format?: ValueFormat}) => string;
}

export interface TooltipRowDef<TTooltipChunk = TooltipDataChunk> {
    /** Unique identifier within one chunk's row list. Used as part of the React key. */
    id: string;
    cells: ReadonlyArray<PluginTooltipRowCell<TTooltipChunk>>;
}
