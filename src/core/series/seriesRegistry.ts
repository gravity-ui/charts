import {CHART_ERROR_CODE, ChartError} from '../../libs';
import type {
    ChartInteractionItem,
    ChartSeries,
    ChartSeriesOptions,
    TooltipDataChunk,
} from '../../types';

import type {ChartPlugin} from './external';
import type {
    LayerRenderData,
    SeriesPlugin,
    SeriesPluginInteraction,
    SeriesPluginLayers,
    SeriesPluginTooltip,
    SeriesPluginTypes,
} from './plugin';
import type {PreparedSeries} from './types';

interface ChartSeriesPluginTypes extends SeriesPluginTypes {
    raw: ChartSeries;
    prepared: PreparedSeries;
    options: ChartSeriesOptions;
    shape: object;
}

/** Core knows the chart types; only the plugin can interpret its geometry and lookup items. */
export interface RegisteredSeriesPlugin extends Omit<
    SeriesPlugin<ChartSeriesPluginTypes>,
    'type' | 'layers' | 'interaction' | 'tooltip'
> {
    type: string;
    layers: SeriesPluginLayers<ChartSeriesPluginTypes, LayerRenderData>;
    interaction?: SeriesPluginInteraction<
        object,
        LayerRenderData,
        ChartInteractionItem,
        TooltipDataChunk
    >;
    tooltip?: SeriesPluginTooltip<
        object,
        TooltipDataChunk,
        TooltipDataChunk,
        ChartSeries | PreparedSeries
    >;
}

declare const seriesPluginTypes: unique symbol;

interface SeriesPluginDefinition<TTypes extends SeriesPluginTypes> {
    readonly [seriesPluginTypes]: TTypes;
}

export type DefinedSeriesPlugin<TPlugin, TTypes extends SeriesPluginTypes> = Omit<
    TPlugin,
    typeof seriesPluginTypes
> &
    SeriesPluginDefinition<TTypes>;

// User options flow into the plugin and its defaults flow back into the chart.
type MatchingOptions<TOptions, TPublicOptions> = [TOptions] extends [TPublicOptions]
    ? [TPublicOptions] extends [TOptions]
        ? unknown
        : never
    : never;

type PublicOptionKeys<TOptions> = TOptions extends object
    ? Extract<keyof ChartSeriesOptions, keyof TOptions>
    : never;

type CompatiblePluginOptions<TTypes> = TTypes extends {options: infer TOptions extends object}
    ? MatchingOptions<Partial<TOptions>, Pick<ChartSeriesOptions, PublicOptionKeys<TOptions>>>
    : unknown;

/** Carry the declared type map to registration without adding runtime fields. */
export function defineSeriesPlugin<TTypes extends SeriesPluginTypes>() {
    return <TPlugin extends SeriesPlugin<TTypes> & CompatiblePluginOptions<TTypes>>(
        plugin: TPlugin,
    ): DefinedSeriesPlugin<TPlugin, TTypes> => plugin as TPlugin & SeriesPluginDefinition<TTypes>;
}

const registry = new Map<string, RegisteredSeriesPlugin>();

export function registerSeriesPlugin<TTypes extends SeriesPluginTypes>(
    plugin: SeriesPluginDefinition<TTypes> & SeriesPlugin<NoInfer<TTypes>>,
) {
    // Core dispatches by series type and sends the shapes back to the plugin that produced them.
    registry.set(plugin.type, plugin as unknown as RegisteredSeriesPlugin);
}

// A binding travels with immutable chart-owned series copies, including through
// asynchronous preparation, zoom and legend spreads. Never attach it to caller data.
const binding = Symbol('series plugin');

export function getBoundPlugin(owner?: object): RegisteredSeriesPlugin | undefined {
    return (owner as {[binding]?: RegisteredSeriesPlugin} | undefined)?.[binding];
}

export function bindSeriesPlugins(plugins: readonly ChartPlugin[]) {
    const local = new Map<string, RegisteredSeriesPlugin>();
    for (const plugin of plugins) {
        const type = plugin?.type;
        if (
            typeof type !== 'string' ||
            !type.trim() ||
            registry.has(type) ||
            local.has(type) ||
            type === 'dataLabels' ||
            type in Object.prototype ||
            type === 'prototype'
        ) {
            throw new ChartError({
                code: CHART_ERROR_CODE.INVALID_DATA,
                message: `Invalid or duplicate series plugin: "${type}"`,
            });
        }
        local.set(type, plugin as unknown as RegisteredSeriesPlugin);
    }
    return <T extends {type: string}>(series: T): T => {
        const plugin = local.get(series.type);
        return plugin ? {...series, [binding]: plugin} : series;
    };
}

export function bindPreparedSeries<T extends object>(items: T[], source: object): T[] {
    const plugin = getBoundPlugin(source);
    return plugin ? items.map((item) => ({...item, [binding]: plugin})) : items;
}

/** Lookup groups contain opaque geometry. Only the owning plugin can interpret it. */
export function createShapeLookup(source: object): object[] {
    const plugin = getBoundPlugin(source);
    return plugin ? Object.assign([] as object[], {[binding]: plugin}) : [];
}

export function findSeriesPlugin(type: string, owner?: object): RegisteredSeriesPlugin | undefined {
    const bound = getBoundPlugin(owner);
    return bound?.type === type ? bound : registry.get(type);
}

export function getSeriesPlugin(series: string | {type: string}): RegisteredSeriesPlugin {
    const type = typeof series === 'string' ? series : series.type;
    const plugin = typeof series === 'string' ? registry.get(type) : findSeriesPlugin(type, series);
    if (!plugin) {
        throw new ChartError({message: `Unknown series type: "${type}"`});
    }
    return plugin;
}

export function hasSeriesPlugin(type: string): boolean {
    return registry.has(type);
}

export function getRegisteredSeriesTypes(): string[] {
    return [...registry.keys()];
}
