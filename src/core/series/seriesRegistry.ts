import {ChartError} from '../../libs';
import type {ChartSeries, MeaningfulAny} from '../../types';

import type {SeriesPlugin} from './plugin';

const registry = new Map<string, SeriesPlugin>();

interface PluginRegistration extends SeriesPlugin<
    MeaningfulAny,
    MeaningfulAny,
    MeaningfulAny,
    MeaningfulAny
> {
    type: ChartSeries['type'];
}

export function registerSeriesPlugin(plugin: PluginRegistration) {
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
