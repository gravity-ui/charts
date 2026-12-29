import {merge} from '~core/utils/merge';

import type {ChartSeriesOptions} from '../../types';

import type {SeriesRegistry} from './seriesRegistry';
import type {PreparedSeriesOptions} from './types';

export const getPreparedOptions = (
    options: ChartSeriesOptions | undefined,
    registry: SeriesRegistry,
): PreparedSeriesOptions => {
    const defaults: Record<string, unknown> = {};
    for (const [type, {series}] of registry) {
        const {optionsDefaults} = series;
        if (optionsDefaults) {
            defaults[type] = optionsDefaults;
        }
    }
    return merge({}, defaults, options);
};
