import {ChartError} from '../../libs';
import type {
    ChartInteractionItem,
    ChartSeries,
    ChartSeriesOptions,
    TooltipDataChunk,
} from '../../types';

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
export const builtInSeriesRegistry: SeriesRegistry = registry;

export function findSeriesPlugin(type: string, plugins: SeriesRegistry = registry) {
    return plugins.get(type);
}

export function getSeriesPlugin(
    type: string,
    plugins: SeriesRegistry = registry,
): RegisteredSeriesPlugin {
    const plugin = findSeriesPlugin(type, plugins);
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
