import {ChartError} from '../../libs';
import type {
    ChartInteractionItem,
    ChartSeries,
    ChartSeriesOptions,
    MeaningfulAny,
    TooltipDataChunk,
} from '../../types';

import type {
    LayerRenderData,
    RenderShapesArgs,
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
    allRaw: ChartSeries;
    allPrepared: PreparedSeries;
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
        ChartSeries['data'][number],
        ChartSeries | PreparedSeries
    >;
}

type ErasedSeriesPlugin = SeriesPlugin<{
    [Key in keyof Required<SeriesPluginTypes>]: MeaningfulAny;
}>;

interface PluginRegistration extends Omit<
    ErasedSeriesPlugin,
    'series' | 'layers' | 'tooltip' | 'interaction'
> {
    series: Omit<ErasedSeriesPlugin['series'], 'prepare'> & Pick<SeriesPlugin['series'], 'prepare'>;
    layers: ErasedSeriesPlugin['layers'];
}

type ShapeEntry<T> = T extends {shapes: (infer TShape)[]}
    ? TShape
    : T extends (infer TShape)[]
      ? TShape
      : never;

type RegistrationRenderData<T extends PluginRegistration> = Awaited<
    ReturnType<T['layers']['prepareData']>
>['renderData'];

type RegistrationLayerOptions<T extends PluginRegistration> = Parameters<
    T['layers']['prepareData']
>[0]['seriesOptions'];

type RegistrationTooltipChunk<T extends PluginRegistration> = Extract<
    TooltipDataChunk,
    {series: {type: T['type']}}
>;

interface RegistrationHooks<T extends PluginRegistration> {
    layers: {
        render: (
            args: RenderShapesArgs<RegistrationRenderData<T>, RegistrationLayerOptions<T>>,
        ) => ReturnType<ErasedSeriesPlugin['layers']['render']>;
    };
    tooltip?: SeriesPluginTooltip<
        ShapeEntry<RegistrationRenderData<T>>,
        MeaningfulAny,
        RegistrationTooltipChunk<T>,
        MeaningfulAny,
        MeaningfulAny
    >;
    interaction?: SeriesPluginInteraction<
        ShapeEntry<RegistrationRenderData<T>>,
        RegistrationRenderData<T>
    >;
}

const registry = new Map<string, RegisteredSeriesPlugin>();

export function registerSeriesPlugin<T extends PluginRegistration>(
    plugin: T & RegistrationHooks<NoInfer<T>>,
) {
    // Core dispatches by series type and sends the shapes back to the plugin that produced them.
    registry.set(plugin.type, plugin as unknown as RegisteredSeriesPlugin);
}

export function findSeriesPlugin(type: string): RegisteredSeriesPlugin | undefined {
    return registry.get(type);
}

export function getSeriesPlugin(type: string): RegisteredSeriesPlugin {
    const plugin = findSeriesPlugin(type);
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
