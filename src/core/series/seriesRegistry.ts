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

export type SeriesRegistry = ReadonlyMap<string, RegisteredSeriesPlugin>;

export function createSeriesRegistry(plugins: readonly ChartPlugin[] = []): SeriesRegistry {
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
    return local;
}

// Bind only fresh chart-owned copies. Spreading a series into another chart's config
// must never carry an executable descriptor along with the user's fields.
const bindings = new WeakMap<object, RegisteredSeriesPlugin>();

export function getBoundPlugin(owner: object) {
    return bindings.get(owner);
}

export function bindSeries<T extends {type: string}>(series: T, plugins: SeriesRegistry): T {
    const plugin = plugins.get(series.type);
    if (!plugin) return series;
    const copy = {...series};
    bindings.set(copy, plugin);
    return copy;
}

/** Preserve the owner when core derives a new raw or prepared series. */
export function deriveSeries<T extends object>(source: object, copy: T): T {
    const plugin = bindings.get(source);
    if (plugin) bindings.set(copy, plugin);
    return copy;
}

export function findSeriesPlugin(
    type: string,
    plugins?: SeriesRegistry,
): RegisteredSeriesPlugin | undefined {
    return plugins?.get(type) ?? registry.get(type);
}

export function getSeriesPlugin(
    series: string | {type: string},
    plugins?: SeriesRegistry,
): RegisteredSeriesPlugin {
    const type = typeof series === 'string' ? series : series.type;
    const bound = !plugins && typeof series !== 'string' ? getBoundPlugin(series) : undefined;
    const plugin = bound?.type === type ? bound : findSeriesPlugin(type, plugins);
    if (!plugin) {
        throw new ChartError({message: `Unknown series type: "${type}"`});
    }
    return plugin;
}

export function getRegisteredSeriesTypes(): string[] {
    return [...registry.keys()];
}
