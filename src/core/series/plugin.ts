import type {Dispatch} from 'd3-dispatch';
import type {ScaleOrdinal} from 'd3-scale';

import type {
    ChartInteractionItem,
    ChartSeries,
    ChartSeriesOptions,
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
import type {SeriesShapeData, SeriesShapeGroup, ShapeLabels, SvgLabel} from '../shapes/types';
import type {InteractionElement, InteractionElementsArgs} from '../utils/chart-interaction';
import type {GradientGeometry} from '../utils/gradient-reference';
import type {NearestCandidate, PrepareNearestDataArgs} from '../utils/nearest-point';
import type {GetTooltipDataFn} from '../utils/tooltip-helpers';
import type {FilterSeriesDataArgs, SeriesDataSelection} from '../zoom/filter-data';
import type {ZoomState} from '../zoom/types';

import type {AxisDomainValue, SeriesAxes} from './axis-contract';
import type {PreparedLegendOptions, PreparedSeries, PreparedSeriesOptions} from './types';

export type {AxisDomainValue, DomainAxis, DomainViewport, GetAxisDataArgs} from './axis-contract';

export interface GetLayerKeyArgs<TSeries> {
    series: TSeries;
    /** Core-provided key for this occurrence: type/index for raw input, id for prepared input. */
    seriesKey: string;
}

export interface GetClipPathArgs {
    isRangeSlider: boolean;
    yAxis: readonly Pick<ChartYAxis, 'min' | 'max'>[];
    zoomState?: Readonly<Partial<ZoomState>>;
}

export type SeriesClipPath = 'bounds' | 'horizontal' | false;

export interface PrepareSeriesArgs<T = ChartSeries> {
    series: T[];
    seriesOptions?: ChartSeriesOptions;
    legend: PreparedLegendOptions;
    colorScale: ScaleOrdinal<string, string>;
    colors: string[];
    xAxis?: ChartXAxis | null;
    yAxis?: ChartYAxis[];
}

export interface PrepareShapeDataArgs {
    series: PreparedSeries[];
    boundsWidth: number;
    boundsHeight: number;
    seriesOptions: PreparedSeriesOptions;
    xAxis?: PreparedXAxis | null;
    yAxis?: PreparedYAxis[];
    xScale?: ChartScale;
    yScale?: (ChartScale | undefined)[];
    split?: PreparedSplit;
    isOutsideBounds?: (x: number, y: number) => boolean;
    isRangeSlider?: boolean;
    otherLayers?: ShapeLabels[];
    /**
     * All visible series of the chart in config order, including the ones from other layers.
     * Every layer receives the same list, so a plugin can account for series outside its own layer.
     */
    allSeries?: PreparedSeries[];
}

export interface PrepareShapeDataResult<TShape extends object = object> {
    /**
     * Prepared shapes, either a flat array or a group with shared labels and markers.
     * Core passes the array entries or the group's `shapes` to `tooltip.prepareData`
     * and `interaction.prepareNearestData`.
     */
    renderData: (SeriesShapeData & TShape)[] | SeriesShapeGroup<TShape>;
    /** Reuse projected paint geometry as the full-series reference when the view is unfiltered. */
    gradientGeometry?: GradientGeometry[];
    /** Labels belonging to the whole plugin layer, independent of any one series. */
    labels?: SvgLabel[];
}

export interface GetTooltipValueArgs<TTooltipChunk = TooltipDataChunk> {
    item: TTooltipChunk;
    xAxis?: ChartXAxis | null;
    /** Y axis assigned to this item's series (defaults to axis 0). */
    yAxis?: ChartYAxis;
}

export interface SeriesPluginZoomOptions<TSeries = ChartSeries> {
    /** Supported brush directions. */
    types: ZoomType[];
    /** Preferred direction when chart.zoom.type is omitted. */
    defaultType?: ZoomType;
    /** Omit for scalar point filtering; return original points separately from retained shape anchors. */
    filterData?(args: FilterSeriesDataArgs<TSeries>): SeriesDataSelection;
}

export interface RenderShapesArgs {
    /** SVG container for series geometry, such as lines, areas, bars, and sectors. */
    plot: SVGGElement;
    /** SVG container for labels above the layer's shapes and markers, clipped like `plot`. */
    labelsPlot: SVGGElement;
    preparedData: SeriesShapeData[];
    labels?: SvgLabel[];
    seriesOptions: PreparedSeriesOptions;
    boundsWidth: number;
    boundsHeight: number;
    dispatcher?: Dispatch<object>;
    /** Register asynchronous DOM work during renderShapes; synchronous renderers can omit this. */
    registerCompletion?: (completion: Promise<void>) => void;
    /** Aborted when this preparation is superseded or its owner unmounts. */
    signal?: AbortSignal;
}

export interface ValidateSeriesArgs<T = ChartSeries> {
    /** The series being validated. */
    series: T;
    /** All series in the chart. Needed only by collection-level checks (e.g. treemap uniqueness); other types ignore it. */
    allSeries: ChartSeries[];
    seriesOptions?: ChartSeriesOptions;
    xAxis?: ChartXAxis;
    yAxis?: ChartYAxis[];
}

export interface SeriesPlugin<
    T extends ChartSeries = ChartSeries,
    TPreparedTooltipChunk extends {data: unknown; series: object} = TooltipDataChunk,
    TFormatContext extends CustomFormatContext = CustomFormatContext,
    TShape extends object = object,
> {
    // --- Metadata ---

    /** Unique series type identifier (e.g. `'line'`, `'bar-x'`). Used for plugin lookup and CSS class generation. */
    type: T['type'];
    /** Defaults merged with the user's options for this series type. */
    optionsDefaults?: ChartSeriesOptions[T['type'] & keyof ChartSeriesOptions];
    /** true enables Cartesian axes with scalar defaults. Omit or use false for series without axes. */
    axes?: boolean | SeriesAxes<T | Extract<PreparedSeries, {type: T['type']}>>;
    /**
     * Selects the layer for one raw/prepared series occurrence. Equal keys share a layer.
     * Omit to use series.type: all series of this plugin share one layer by default.
     * Use stable, chart-unique layer keys; core rejects keys shared by different types.
     * Return seriesKey for an independent layer.
     * Core preserves member order and orders layers by their first occurrence.
     * TODO: Support line1 / [bar1.1 + bar1.2 stack] / line2 / bar2 by separating shared bar
     * geometry from render-layer partitioning, retaining source order, and defining placement
     * for groups whose members straddle other layers. Built-in bars still use one layer per type.
     */
    getLayerKey?(args: GetLayerKeyArgs<T | Extract<PreparedSeries, {type: T['type']}>>): string;
    /**
     * Shape-group clipping: plot bounds by default, an expanded vertical region, or no clipping.
     * Does not control the separate marker, annotation, and HTML-label layers.
     */
    getClipPath?(args: GetClipPathArgs): SeriesClipPath;
    /** Supported zoom directions and point-filtering behavior. Omit to disable zoom. */
    zoom?: SeriesPluginZoomOptions<T | Extract<PreparedSeries, {type: T['type']}>>;

    // --- Validation ---

    /**
     * Validates type-specific series config. Called once per series by `validateData`.
     * Should throw a `ChartError` on invalid input. Omit for types that need no validation.
     */
    validate?(args: ValidateSeriesArgs<T>): void;

    // --- Data preparation ---

    /** Transforms raw chart series config into prepared series objects used throughout the render pipeline. */
    prepareSeries(args: PrepareSeriesArgs): PreparedSeries[] | Promise<PreparedSeries[]>;
    /** Pixel extents relative to anchors on the initial scales. Core fits free continuous axes. */
    measureBounds?(
        args: MeasureBoundsArgs<Extract<PreparedSeries, {type: T['type']}>>,
    ): AxisPaddingPoint[];
    /**
     * Returns the value of a data point that places it on a continuous color scale.
     * `getDomainForContinuousColorScale` coerces the result to a number and builds the `[min, max]`
     * domain from it, over the raw series data (before shape data is prepared).
     * Return undefined for points that do not contribute a color value.
     * Omit for types that do not support a continuous color scale (e.g. treemap, sankey, radar).
     */
    getColorValue?(data: T['data'][number]): number | string | null | undefined;
    /** Computes shape data (geometry, labels, markers) once per render. */
    prepareShapeData(
        args: PrepareShapeDataArgs,
    ): PrepareShapeDataResult<TShape> | Promise<PrepareShapeDataResult<TShape>>;

    /** Full-series geometry for paints anchored before visible-range filtering. Omit for solid paints. */
    prepareGradientGeometry?(
        args: PrepareShapeDataArgs,
    ): GradientGeometry[] | Promise<GradientGeometry[]>;

    // --- Rendering ---

    /** Renders shapes into `plot` and labels into `labelsPlot`. May return a cleanup function. */
    renderShapes(args: RenderShapesArgs): (() => void) | void;

    // --- Interaction ---

    interaction?: {
        /** All eligible reference positions, without tooltip filtering or per-plugin selection. */
        prepareNearestData: (args: PrepareNearestDataArgs<NoInfer<TShape>>) => NearestCandidate[];
        /** Enumerates series geometry and data, excluding labels, halos and connectors. */
        getTargetElements(args: InteractionElementsArgs): InteractionElement[];
        /** Converts a selection containing multiple data parts into its public item. */
        getClosestItem?(item: NoInfer<TPreparedTooltipChunk>): ChartInteractionItem;
    };

    // --- Tooltip ---

    /** Display hooks accept prepared chunks and public input to `ChartTooltipContent`. */
    tooltip?: SeriesPluginTooltip<
        TShape,
        TPreparedTooltipChunk,
        NoInfer<TPreparedTooltipChunk> | Extract<TooltipDataChunk, {series: {type: T['type']}}>,
        T['data'][number],
        T | Extract<PreparedSeries, {type: T['type']}>,
        TFormatContext
    >;
}

export interface SeriesPluginTooltip<
    TShape,
    TPreparedChunk extends {data: unknown; series: object},
    TDisplayChunk,
    TPoint,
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
    header?: SeriesPluginTooltipHeader<TDisplayChunk, TPoint, THeaderSeries>;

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

export interface SeriesPluginTooltipHeader<
    TChunk = TooltipDataChunk,
    TPoint = unknown,
    TSeries = unknown,
> {
    /** Unformatted header value, resolved once before applying headerFormat. */
    getValue: (args: GetTooltipValueArgs<TChunk>) => AxisDomainValue;
    /** Visibility override for a point's group when determining the default header format. */
    getPointGroupEnabled?(args: {data: TPoint; series: TSeries}): boolean | undefined;
    /** Axis supplying this header's value and category formatting context. */
    axis?: 'x' | 'y';
    /** Require an explicit headerFormat before displaying this header. Defaults to false. */
    requiresFormat?: boolean;
    /** Higher priorities win in mixed tooltips; ties keep the first hovered chunk. Defaults to 0. */
    priority?: number;
}

export interface PluginTooltipRowCell<TTooltipChunk = TooltipDataChunk> extends Omit<
    TooltipRowCellItem,
    'source'
> {
    source: string | ((args: {item: TTooltipChunk}) => unknown);
    /** Formats a plugin cell once using the resolved value format; not part of public tooltip.rows. */
    formatValue?: (args: {item: TTooltipChunk; value: unknown; format?: ValueFormat}) => string;
}

export interface TooltipRowDef<TTooltipChunk = TooltipDataChunk> {
    /** Unique identifier within one chunk's row list. Used as part of the React key. */
    id: string;
    cells: ReadonlyArray<PluginTooltipRowCell<TTooltipChunk>>;
}
