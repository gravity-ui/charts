import {range} from 'd3-array';
import {scaleLinear} from 'd3-scale';

import type {SeriesRegistry} from '~core/series/seriesRegistry';

import type {ChartData} from '../../types';
import {getSeriesPlugin} from '../series/seriesRegistry';

export function getDomainForContinuousColorScale(args: {
    registry?: SeriesRegistry;
    series: ChartData['series']['data'];
}): number[] {
    const {series} = args;
    let min = Infinity;
    let max = -Infinity;
    for (const s of series) {
        const getValue = getSeriesPlugin(s.type, args.registry).colorScale?.getValue;

        if (!getValue) {
            throw Error(
                `The method for calculation a domain for a continuous color scale for the "${s.type}" series is not defined`,
            );
        }

        for (const point of s.data) {
            const value = Number(getValue(point));
            if (Number.isFinite(value)) {
                min = Math.min(min, value);
                max = Math.max(max, value);
            }
        }
    }

    return min <= max ? [min, max] : [0, 0];
}

export function getDefaultColorStops(size: number) {
    return range(size).map((d) => d / size);
}

export function getContinuesColorFn(args: {values: number[]; colors: string[]; stops?: number[]}) {
    const {values, colors, stops: customStops} = args;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const stops = customStops ?? getDefaultColorStops(colors.length);
    const color = scaleLinear(stops, colors);

    return (value: number) => {
        const colorValue = (value - min) / (max - min);
        return color(colorValue);
    };
}
