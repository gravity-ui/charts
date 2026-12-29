import {merge} from '~core/utils/merge';

import type {ChartSeriesOptions} from '../../types';

import {getBoundPlugin, getRegisteredSeriesTypes, getSeriesPlugin} from './seriesRegistry';
import type {PreparedSeriesOptions} from './types';

export const getPreparedOptions = (
    options?: ChartSeriesOptions,
    series: readonly {type: string}[] = [],
): PreparedSeriesOptions => {
    const defaults: Record<string, unknown> = {};
    for (const type of getRegisteredSeriesTypes()) {
        const {optionsDefaults} = getSeriesPlugin(type).series;
        if (optionsDefaults) {
            defaults[type] = optionsDefaults;
        }
    }
    for (const item of series) {
        const plugin = getBoundPlugin(item);
        if (plugin?.series.optionsDefaults) {
            defaults[item.type] = plugin.series.optionsDefaults;
        }
    }
    return merge({}, defaults, options);
};
