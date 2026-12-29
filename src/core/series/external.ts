import type {
    ChartData,
    ChartInteractionItem,
    ChartOptions,
    ChartSeries,
    ChartSeriesOptions,
    ChartTooltip,
    ChartTooltipRendererArgs,
    ChartTooltipRowRendererArgs,
    ChartTooltipTotalsAggregationValue,
    ChartTooltipTotalsBuiltInAggregation,
    TooltipDataChunk,
    TooltipRowCellItem,
} from '../../types';

import type {PluginSeries, PluginTooltipChunk, SeriesPlugin, SeriesPluginTypes} from './plugin';

declare const pluginTypes: unique symbol;

/** An external series descriptor. Pass the same object to each Chart that uses this type. */
export interface ChartPlugin {
    readonly type: string;
    readonly [pluginTypes]: {
        raw: PluginSeries;
        options: object;
        tooltipChunk: PluginTooltipChunk;
        interaction: ChartInteractionItem;
    };
}

interface PublicTypes<T extends SeriesPluginTypes> {
    raw: T['raw'];
    options: T extends {options: infer O extends object} ? O : object;
    tooltipChunk: T extends {tooltipChunk: infer C extends PluginTooltipChunk}
        ? C
        : {
              data: T['raw']['data'][number];
              series: T['prepared'];
          };
    interaction: T extends {interaction: infer I extends ChartInteractionItem}
        ? I
        : ChartInteractionItem<T['raw']['data'][number] & object, T['raw']['type']>;
}

export interface DefinedPlugin<T extends SeriesPluginTypes> {
    readonly type: T['raw']['type'];
    readonly [pluginTypes]: PublicTypes<T>;
}

/** Check a descriptor against the series lifecycle without registering it globally. */
export function defineSeriesPlugin<T extends SeriesPluginTypes>(
    plugin: SeriesPlugin<T>,
): DefinedPlugin<T> {
    return plugin as unknown as DefinedPlugin<T>;
}

type Types<P extends readonly ChartPlugin[]> = P[number][typeof pluginTypes];
type Options<T> = T extends {raw: {type: infer K extends string}; options: infer O}
    ? Partial<Pick<O, K & keyof O>>
    : never;
type UnionToIntersection<U> = (U extends unknown ? (value: U) => void : never) extends (
    value: infer I,
) => void
    ? I
    : never;

export type PluginChunk<P extends readonly ChartPlugin[]> =
    | TooltipDataChunk
    | (Types<P>['tooltipChunk'] & {closest?: boolean});

interface RendererArgs<Chunk> extends Omit<ChartTooltipRendererArgs, 'hovered'> {
    hovered: Chunk[];
}

type TooltipWithPlugins<Chunk> = Omit<
    ChartTooltip,
    'renderer' | 'rowRenderer' | 'sorting' | 'totals' | 'rows'
> & {
    renderer?: (args: RendererArgs<Chunk>) => ReturnType<NonNullable<ChartTooltip['renderer']>>;
    rowRenderer?:
        | ((
              args: Omit<ChartTooltipRowRendererArgs, 'hovered'> & {hovered?: Chunk[]},
          ) => ReturnType<NonNullable<ChartTooltip['rowRenderer']>>)
        | null;
    sorting?:
        | Exclude<ChartTooltip['sorting'], (...args: never[]) => unknown>
        | ((a: Chunk, b: Chunk) => number);
    totals?: Omit<NonNullable<ChartTooltip['totals']>, 'aggregation'> & {
        aggregation?:
            | ChartTooltipTotalsBuiltInAggregation
            | ((args: RendererArgs<Chunk>) => ChartTooltipTotalsAggregationValue);
    };
    rows?: Array<{
        renderer?: TooltipWithPlugins<Chunk>['rowRenderer'];
        cells?: Array<
            Omit<TooltipRowCellItem, 'source'> & {
                source: string | ((args: {item: Chunk}) => unknown);
            }
        >;
    }>;
};

/** Built-in configuration plus only the series supplied to this chart. */
export type ChartDataWithPlugins<P extends readonly ChartPlugin[]> = Omit<
    ChartData,
    'series' | 'tooltip' | 'chart'
> & {
    series: {
        data: (ChartSeries | Types<P>['raw'])[];
        options?: ChartSeriesOptions & UnionToIntersection<Options<Types<P>>>;
    };
    tooltip?: TooltipWithPlugins<PluginChunk<P>>;
    chart?: Omit<ChartOptions, 'events'> & {
        events?: Omit<
            NonNullable<
                ChartOptions<
                    Types<P>['interaction'] | ChartInteractionItem<object, ChartSeries['type']>
                >['events']
            >,
            'pointermove'
        > & {
            pointermove?: (
                args: RendererArgs<PluginChunk<P>> | undefined,
                event: PointerEvent,
            ) => void;
        };
    };
};
