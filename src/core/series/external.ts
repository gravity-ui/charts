import type {
    ChartData,
    ChartInteractionItem,
    ChartInteractionSeries,
    ChartOptions,
    ChartSeries,
    ChartSeriesOptions,
    ChartTooltip,
    ChartTooltipRendererArgs,
    MeaningfulAny,
    TooltipDataChunk,
} from '../../types';

import type {
    PluginOptions,
    PluginSeries,
    PluginTooltipChunk,
    PublicPluginChunk,
    SeriesPlugin,
    SeriesPluginTypes,
} from './plugin';

// Both package builds must agree on this type-only key when a CommonJS plugin
// is consumed by an ESM application (and vice versa).
declare const pluginTypes: '__gravityChartsPluginTypes';

/** An external series descriptor. Reuse it across renders of a chart to preserve its selection. */
export interface ChartPlugin {
    readonly type: string;
    readonly [pluginTypes]:
        | {
              raw: PluginSeries;
              options: object;
              tooltipChunk: PluginTooltipChunk;
              interaction: ChartInteractionItem;
          }
        | undefined;
}

type PublicInteraction<I extends ChartInteractionItem> = I extends ChartInteractionItem
    ? Omit<I, 'series'> & {series: ChartInteractionSeries<I['series']['type']>}
    : never;

interface PublicTypes<T extends SeriesPluginTypes> {
    raw: T['raw'];
    options: PluginOptions<T>;
    tooltipChunk: PublicPluginChunk<T>;
    interaction: T extends {interaction: infer I extends ChartInteractionItem}
        ? PublicInteraction<I>
        : ChartInteractionItem<T['raw']['data'][number] & object, T['raw']['type']>;
}

export interface DefinedPlugin<T extends SeriesPluginTypes> {
    readonly type: T['raw']['type'];
    readonly [pluginTypes]: PublicTypes<T> | undefined;
}

// Without a converter, tooltip mode returns the chunk's data and public series metadata.
interface TooltipHit<T extends SeriesPluginTypes> {
    point: PublicTypes<T>['tooltipChunk']['data'];
    series: ChartInteractionSeries<T['raw']['type']>;
}

type TooltipInteraction<T extends SeriesPluginTypes> =
    TooltipHit<T> extends PublicTypes<T>['interaction']
        ? unknown
        : {tooltip?: never} | {interaction: Required<NonNullable<SeriesPlugin<T>['interaction']>>};

interface ExternalPluginTypes extends SeriesPluginTypes {
    tooltipChunk?: PluginTooltipChunk & {
        distance?: never;
        selectable?: never;
        getChunkAtX?: never;
    };
}

type SingleSeriesType<K extends string> = string extends K ? never : UnionToIntersection<K>;

/** Check a descriptor against the series lifecycle without registering it globally. */
export function defineSeriesPlugin<T extends ExternalPluginTypes = never>(
    plugin: NoInfer<
        SeriesPlugin<T> & {type: SingleSeriesType<T['raw']['type']>} & TooltipInteraction<T>
    >,
): DefinedPlugin<T> {
    return plugin as unknown as DefinedPlugin<T>;
}

type Types<P extends readonly ChartPlugin[]> = NonNullable<P[number][typeof pluginTypes]>;
type UnionToIntersection<U> = (U extends unknown ? (value: U) => void : never) extends (
    value: infer I,
) => void
    ? I
    : never;

type ExtraChunk<P extends readonly ChartPlugin[]> = Types<P>['tooltipChunk'] & {closest?: boolean};

export type PluginChunk<P extends readonly ChartPlugin[]> = TooltipDataChunk | ExtraChunk<P>;

// Only renderer arguments inherit a chart registry. Standalone chunks require explicit plugins.
export interface InheritedPlugins<P extends readonly ChartPlugin[]> {
    readonly [pluginTypes]: P | undefined;
}

type PluginTooltip<P extends readonly ChartPlugin[]> = Omit<
    ChartTooltip<MeaningfulAny, ExtraChunk<P>>,
    'renderer'
> & {
    renderer?: (
        args: ChartTooltipRendererArgs<MeaningfulAny, ExtraChunk<P>> & InheritedPlugins<P>,
    ) => ReturnType<NonNullable<ChartTooltip['renderer']>>;
};

/** Built-in configuration plus only the series supplied to this chart. */
export type ChartDataWithPlugins<P extends readonly ChartPlugin[]> = Omit<
    ChartData,
    'series' | 'tooltip' | 'chart'
> & {
    series: {
        data: (ChartSeries | Types<P>['raw'])[];
        options?: ChartSeriesOptions & UnionToIntersection<Types<P>['options']>;
    };
    tooltip?: PluginTooltip<P>;
    chart?: ChartOptions<
        Types<P>['interaction'] | ChartInteractionItem<object, ChartSeries['type']>,
        ExtraChunk<P>
    >;
};
