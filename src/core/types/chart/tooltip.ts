import type {TooltipDataChunkArea} from '../../../plugins/area/public-types';
import type {TooltipDataChunkAreaRange} from '../../../plugins/area-range/public-types';
import type {TooltipDataChunkBarX} from '../../../plugins/bar-x/public-types';
import type {TooltipDataChunkBarY} from '../../../plugins/bar-y/public-types';
import type {TooltipDataChunkFunnel} from '../../../plugins/funnel/public-types';
import type {TooltipDataChunkHeatmap} from '../../../plugins/heatmap/public-types';
import type {TooltipDataChunkLine} from '../../../plugins/line/public-types';
import type {TooltipDataChunkPie} from '../../../plugins/pie/public-types';
import type {TooltipDataChunkRadar} from '../../../plugins/radar/public-types';
import type {TooltipDataChunkSankey} from '../../../plugins/sankey/public-types';
import type {TooltipDataChunkScatter} from '../../../plugins/scatter/public-types';
import type {TooltipDataChunkTreemap} from '../../../plugins/treemap/public-types';
import type {TooltipDataChunkWaterfall} from '../../../plugins/waterfall/public-types';
import type {TooltipDataChunkXRange} from '../../../plugins/x-range/public-types';
import type {TOOLTIP_TOTALS_BUILT_IN_AGGREGATION} from '../../constants';
import type {DateTimeLabelFormats} from '../../utils/time';
import type {MeaningfulAny} from '../misc';
import type {RendererElement} from '../renderer';

import type {AxisPlotBand, AxisPlotLine, AxisPlotShape, ChartXAxis, ChartYAxis} from './axis';
import type {ValueFormat} from './base';
import type {ChartFormats} from './formats';

export type {
    TooltipDataChunkArea,
    TooltipDataChunkAreaRange,
    TooltipDataChunkBarX,
    TooltipDataChunkBarY,
    TooltipDataChunkFunnel,
    TooltipDataChunkHeatmap,
    TooltipDataChunkLine,
    TooltipDataChunkPie,
    TooltipDataChunkRadar,
    TooltipDataChunkSankey,
    TooltipDataChunkScatter,
    TooltipDataChunkTreemap,
    TooltipDataChunkWaterfall,
    TooltipDataChunkXRange,
};

export type TooltipDataChunk<T = MeaningfulAny> = (
    | TooltipDataChunkBarX<T>
    | TooltipDataChunkBarY<T>
    | TooltipDataChunkPie<T>
    | TooltipDataChunkScatter<T>
    | TooltipDataChunkLine<T>
    | TooltipDataChunkArea<T>
    | TooltipDataChunkAreaRange<T>
    | TooltipDataChunkTreemap<T>
    | TooltipDataChunkSankey<T>
    | TooltipDataChunkWaterfall<T>
    | TooltipDataChunkRadar<T>
    | TooltipDataChunkHeatmap<T>
    | TooltipDataChunkFunnel<T>
    | TooltipDataChunkXRange<T>
) & {
    /** Marks the chunk nearest to the pointer. At most one chunk in `hovered` has it set to `true`. */
    closest?: boolean;
};

export interface ChartTooltipRendererArgs<T = MeaningfulAny, TExtra = never> {
    hovered: (TooltipDataChunk<T> | TExtra)[];
    /** Plot lines that intersect with the current pointer position. */
    hoveredPlotLines?: AxisPlotLine[];
    /** Plot bands that contain the current pointer position. */
    hoveredPlotBands?: AxisPlotBand[];
    /** Plot shapes that contain the current pointer position. */
    hoveredPlotShapes?: AxisPlotShape[];
    xAxis?: ChartXAxis | null;
    /** First Y axis, retained for single-axis callbacks. */
    yAxis?: ChartYAxis;
    /** All Y axes. A series uses its `yAxis` index, defaulting to axis 0. */
    yAxes?: ChartYAxis[];
    /** Formatting settings for tooltip header row (includes computed default). */
    headerFormat?: ValueFormat;
    /**
     * The chart-level `tooltip.valueFormat`. Spreading these args into `ChartTooltipContent`
     * passes it.
     */
    valueFormat?: ValueFormat;
    /**
     * The chart's formatting defaults, `formats`.
     * Pass them to `ChartTooltipContent` to format values like the default tooltip:
     * spreading these args into `ChartTooltipContent` does it.
     */
    formats?: ChartFormats;
}

export interface ChartTooltipTotalsAggregationArgs<
    T = MeaningfulAny,
    TExtra = never,
> extends ChartTooltipRendererArgs<T, TExtra> {}

export type ChartTooltipTotalsBuiltInAggregation =
    (typeof TOOLTIP_TOTALS_BUILT_IN_AGGREGATION)[keyof typeof TOOLTIP_TOTALS_BUILT_IN_AGGREGATION];

export type ChartTooltipTotalsAggregationValue = number | string | undefined;

export type ChartTooltipRowRendererArgs<TExtra = never> = {
    id: string;
    name: string;
    active?: boolean;
    /**
     * Color of the hovered point as a plain CSS color value — never the built-in swatch
     * markup, since a custom row paints its own. Resolved from the point's own color when
     * it has one, and from the series color otherwise; for a gradient series it is the
     * gradient sampled at that point.
     *
     * `undefined` for series types whose tooltip has no color cell (e.g. `waterfall`).
     * When `rows[].cells` overrides the color cell, its `source` decides the value instead.
     */
    color?: string;
    striped?: boolean;
    /** Scalar point value; area-range uses its width (y1 - y0). */
    value: string | number | null | undefined;
    /** Display value; the default area-range row formats both boundaries independently. */
    formattedValue?: string;
    hovered?: (TooltipDataChunk<unknown> | TExtra)[];
    /** All Y axes, for resolving coordinates of hovered series on different axes. */
    yAxes?: ChartYAxis[];
    /**
     * CSS class name pre-built with active/striped modifiers.
     * Apply it to the root `<tr>` element of the returned row: `<tr className={className}>`.
     */
    className?: string;
};

export type ChartTooltipSortComparator<T = MeaningfulAny, TExtra = never> = (
    a: TooltipDataChunk<T> | TExtra,
    b: TooltipDataChunk<T> | TExtra,
) => number;

type TooltipRowCellItemSourceFn<TExtra> = (args: {item: TooltipDataChunk | TExtra}) => unknown;

export interface TooltipRowCellItem<TExtra = never> {
    /** Cell identifier; also used to resolve arguments for custom row renderers. */
    id: string;
    /**
     * What to render in the cell:
     * - Data field: `'data.fieldName'` — the lodash-style path `fieldName` in `chunk.data`.
     * - Series field: `'series.fieldName'` — the lodash-style path `fieldName` in `chunk.series`.
     */
    source: string | TooltipRowCellItemSourceFn<TExtra>;
    /**
     * Optional value format applied when the source resolves to a raw value.
     *
     * For default rendering of the built-in `'value'` cell, format priority (highest to lowest):
     * `cell.format` → `series.tooltip.valueFormat` → `tooltip.valueFormat`.
     */
    format?: ValueFormat;
    align?: 'start' | 'center' | 'end';
    /** Optional fixed width for the cell (e.g. `'16px'`). */
    width?: string;
}

export interface ChartTooltipRowCells {
    items?: TooltipRowCellItem[];
}

export interface ChartTooltipRow<TExtra = never> {
    /**
     * Custom renderer for a single tooltip row.
     *
     * Takes precedence over `tooltip.rowRenderer`. Arguments are resolved from this row's cells.
     *
     * The returned React element must be a `<tr>`. Apply the `className` arg to get
     * the correct active/striped styles.
     * If a string is returned, it is parsed as HTML and must be a `<tr>…</tr>` element.
     */
    renderer?: ((args: ChartTooltipRowRendererArgs<TExtra>) => RendererElement | string) | null;
    /**
     * Cells for this row. Supply the default rendering and values passed to custom row renderers.
     */
    cells?: TooltipRowCellItem<TExtra>[];
}

export interface ChartTooltip<T = MeaningfulAny, TExtra = never> {
    enabled?: boolean;
    /** Specifies the renderer for the tooltip. If returned null default tooltip renderer will be used. */
    renderer?: (args: ChartTooltipRendererArgs<T, TExtra>) => RendererElement | null;
    /**
     * Custom renderer applied to each resolved tooltip row, including rows provided by plugins.
     * A row's `rows[].renderer` takes precedence.
     *
     * The returned React element must be a `<tr>` so that it fits into the table layout used by the tooltip.
     * Apply the `className` arg to the root `<tr>` to get the correct active/striped styles.
     *
     * If a string is returned, it will be parsed as HTML and rendered as-is — the string must be a complete
     * `<tr>...</tr>` element.
     * @example React element
     * ```tsx
     * rowRenderer: ({id, name, value, className}) => (
     *   <tr key={id} className={className}>
     *     <td>{name}</td>
     *     <td>{value}</td>
     *   </tr>
     * )
     * ```
     * @example Raw HTML string
     * ```ts
     * rowRenderer: ({name, value, className}) =>
     *   `<tr class="${className}"><td>${name}</td><td>${value}</td></tr>`
     * ```
     */
    rowRenderer?: ((args: ChartTooltipRowRendererArgs<TExtra>) => RendererElement | string) | null;
    /**
     * Explicit row definitions that replace the plugin-provided rows.
     * Each row can define cells and override `rowRenderer` with its own `renderer`.
     */
    rows?: ChartTooltipRow<TExtra>[];
    pin?: {
        enabled?: boolean;
        modifierKey?: 'altKey' | 'metaKey';
    };
    /** Show tooltip at most once per every ```throttle``` milliseconds */
    throttle?: number;
    /**
     * Formatting settings for tooltip value.
     *
     * Fallback for value cells: overridden by `series.tooltip.valueFormat`,
     * and then by `rows[].cells[].format` for default cell rendering.
     * Takes precedence over the default format inferred from the axis type.
     */
    valueFormat?: ValueFormat;
    /**
     * Formatting settings for tooltip header row.
     * Defaults to the selected header's axis format for Cartesian series, including waterfall.
     * Radar headers require an explicit format; series without headers remain headerless.
     * On category axes, unresolved values omit the header and do not call a custom formatter.
     * On linear/datetime axes and radar charts, a custom formatter can return a placeholder
     * for a missing value. Without a custom formatter, missing values omit the header.
     */
    headerFormat?: ValueFormat;
    /** Settings for totals block in tooltip */
    totals?: {
        /**
         * The aggregation method for calculating totals.
         * It can be a built-in function (e.g., 'sum') or a custom function.
         * Area-range contributes its width (y1 - y0); x-range contributes its duration (abs(x1 - x0)).
         * X-range intervals on category X axes are excluded from built-in totals.
         * 'sum' adds interval widths, not interval unions.
         * On datetime X axes, x-range durations are in milliseconds. Set totals.valueFormat
         * to format them as durations, e.g. with a custom formatter, rather than as dates.
         * @default 'sum'
         */
        aggregation?:
            | ChartTooltipTotalsBuiltInAggregation
            | ((
                  args: ChartTooltipTotalsAggregationArgs<MeaningfulAny, TExtra>,
              ) => ChartTooltipTotalsAggregationValue);
        /**
         * Enables/disables the display of totals
         * @default false
         */
        enabled?: boolean;
        /** The label text for the totals. For built-in aggregations, the label can be omitted. */
        label?: string;
        /** Formatting settings for totals tooltip value. */
        valueFormat?: ValueFormat;
    };
    /**
     * Can be used for the UI automated test.
     * It is assigned as a data-qa attribute to an element.
     */
    qa?: string;
    /**
     * Controls the order of tooltip rows. Applied to `hovered` before rendering.
     * Use a custom comparator `(a, b) => number` for arbitrary ordering.
     */
    sorting?:
        | {
              /**
               * Determines what data should be used to sort by.
               * `'value'` uses the numeric value of each series point: `y` for most series
               * (line, area, bar-x, scatter), `x` for bar-y, and `value` for
               * pie, radar, heatmap, treemap, funnel. Category indices are resolved on each
               * series' axis. Ascending order is missing values, numbers, then category
               * strings (lexicographically). NaN precedes other numbers. Descending
               * order reverses these groups.
               * Waterfall uses `y` for changes and the running balance for subtotals and totals.
               * Area-range uses its width (y1 - y0). X-range uses its duration (abs(x1 - x0)).
               * On category X axes, x-range has no sorting value.
               * Leave unset to disable sorting.
               */
              key?: 'value' | undefined;
              /**
               * Sorting direction.
               * @default 'asc'
               */
              direction?: 'asc' | 'desc';
          }
        | ChartTooltipSortComparator<T, TExtra>;
    /**
     * Per-granularity display formats for the default datetime tooltip header.
     * Ignored when `headerFormat` is set.
     *
     * Each value is a format string in the same form as the `format` argument to
     * [`DateTime#format`](https://gravity-ui.github.io/date-utils/pages/api/DateTime/overview.html) in `@gravity-ui/date-utils`
     * (see the **`FormatInput`** type there): Day.js–style tokens, e.g. `YYYY`, `MM`, `DD`, `HH`, `mm`, `ss`, `SSS`, `MMM`.
     *
     * Partial objects are merged with the built-in `DATETIME_LABEL_FORMATS`; omitted keys keep defaults.
     * @example ISO-like date and time
     * ```ts
     * dateTimeLabelFormats: { day: 'YYYY-MM-DD', hour: 'YYYY-MM-DD HH:mm', minute: 'YYYY-MM-DD HH:mm' }
     * ```
     * @example US-style calendar date
     * ```ts
     * dateTimeLabelFormats: { day: 'MM/DD/YYYY', week: 'MM/DD/YYYY' }
     * ```
     * @example Only sub-day precision (other units stay defaults)
     * ```ts
     * dateTimeLabelFormats: { hour: 'HH:mm', minute: 'HH:mm', second: 'HH:mm:ss' }
     * ```
     * @example Coarse ranges: short month and full year
     * ```ts
     * dateTimeLabelFormats: { month: 'YYYY-MM', year: 'YYYY' }
     * ```
     * @example Localized-style month label with day precision unchanged
     * ```ts
     * dateTimeLabelFormats: { month: 'MMMM YYYY' }
     * ```
     * @see https://gravity-ui.github.io/date-utils/pages/api/DateTime/overview.html
     */
    dateTimeLabelFormats?: DateTimeLabelFormats;
    /** CSS property `z-index` for the tooltip popup */
    zIndex?: number;
}
