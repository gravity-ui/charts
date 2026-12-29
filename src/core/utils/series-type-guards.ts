import {getSeriesPlugin} from '../series/seriesRegistry';
import type {SeriesRegistry} from '../series/seriesRegistry';

type KnownSeriesType<T> = T extends {type: infer K extends string}
    ? string extends K
        ? never
        : K
    : never;

/** Narrow a mixed chart's series by a known, uniquely registered type. */
export function isSeriesOfType<T extends {type: string}, const K extends KnownSeriesType<T>>(
    series: T,
    type: K,
): series is Extract<T, {type: K}> {
    return series.type === type;
}

export interface UnknownSeries {
    type: string;
    data: unknown;
}

/**
 * Checks whether the series should be drawn with axes.
 * @param series - The series object to check.
 * @returns `true` if the series should be drawn with axes, `false` otherwise.
 */
export function isAxisRelatedSeries(series: UnknownSeries, registry?: SeriesRegistry) {
    return Boolean(getSeriesPlugin(series.type, registry).axes);
}
