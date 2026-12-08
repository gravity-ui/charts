import {ChartError} from '../../libs';
import type {ChartSeries, CustomFormatContext} from '../../types';

import type {SeriesPlugin} from './plugin';

const registry = new Map<string, SeriesPlugin>();

export function registerSeriesPlugin<
    TType extends ChartSeries['type'],
    TPreparedChunk extends {data: unknown; series: object},
    TFormatContext extends CustomFormatContext,
    TShape extends object,
>(
    plugin: {type: TType} & SeriesPlugin<
        Extract<ChartSeries, {type: NoInfer<TType>}>,
        TPreparedChunk,
        TFormatContext,
        TShape
    >,
) {
    // Core dispatches by type and returns lookup data only to the plugin that produced it.
    registry.set(plugin.type, plugin as unknown as SeriesPlugin);
}

export function findSeriesPlugin(type: string): SeriesPlugin | undefined {
    return registry.get(type);
}

export function getSeriesPlugin(type: string): SeriesPlugin {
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
