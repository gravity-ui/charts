import {merge} from '~core/utils/merge';

import type {ChartSeriesOptions} from '../../types';

import {createSeriesRegistry} from './seriesRegistry';
import type {SeriesRegistry} from './seriesRegistry';
import type {PreparedSeriesOptions} from './types';

export const getPreparedOptions = (
    options?: ChartSeriesOptions,
    registry: SeriesRegistry = createSeriesRegistry(),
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
