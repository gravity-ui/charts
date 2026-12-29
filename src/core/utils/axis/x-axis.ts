import type {SeriesRegistry} from '~core/series/seriesRegistry';

import type {ChartScale, PreparedAxis, PreparedSeries} from '../../../hooks';
import type {AxisDomainValue} from '../../series/axis-contract';
import {getAxisCoordinateValues} from '../../series/axis-domain';
import {getSeriesAxisTicks} from '../../series/axis-policies';
import {getMinSpaceBetween} from '../array';
import {getScaleTicks} from '../ticks';

import {
    getExplicitAxisTickValues,
    getTicksCountByPixelInterval,
    isBandScale,
    thinOut,
} from './common';

const DEFAULT_TICKS_COUNT = 10;

type TickValue = {x: number; value: number | string | Date};

export function getAutomaticXAxisTickValues({
    registry,
    axis,
    labelLineHeight,
    scale,
    series,
}: {
    axis: PreparedAxis;
    labelLineHeight: number;
    scale: ChartScale;
    registry?: SeriesRegistry;
    series?: PreparedSeries[];
}): TickValue[] {
    if ('ticks' in scale && typeof scale.ticks === 'function') {
        const range = scale.range();
        const axisWidth = Math.abs(range[0] - range[1]);
        if (!axisWidth) {
            return [];
        }

        let coordinates: AxisDomainValue[] | undefined;
        const getCoordinates = () => {
            coordinates ??= series ? getAxisCoordinateValues(series, 'x', undefined, registry) : [];
            return coordinates;
        };
        const count = getTicksCountByPixelInterval({axis, axisWidth});
        const scaleTicksCount =
            count ??
            (series
                ? Math.min(new Set(getCoordinates()).size, DEFAULT_TICKS_COUNT)
                : DEFAULT_TICKS_COUNT);
        const request = series
            ? getSeriesAxisTicks(series, 'x', {registry, getValues: getCoordinates, count})
            : undefined;
        const dateTimeLabelFormats =
            axis.type === 'datetime' ? axis.labels.dateTimeLabelFormats : undefined;
        const scaleTicks =
            request?.values ??
            getScaleTicks({
                scale,
                ticksCount: request?.count ?? scaleTicksCount,
                dateTimeLabelFormats,
            });

        const originalTickValues = scaleTicks.map((t) => ({
            x: scale(t as number | Date),
            value: t,
        }));

        if (originalTickValues.length <= 1) {
            return originalTickValues;
        }

        // first, we try to draw "beautiful" tick values
        let result = originalTickValues;
        let availableSpaceForLabel =
            getMinSpaceBetween(result, (d) => d.x) - axis.labels.padding * 2;
        let ticksCount = result.length - 1;
        let lastMultiTickResult = result;
        const triedCounts = new Set<number>();
        while (availableSpaceForLabel < labelLineHeight && result.length > 1) {
            ticksCount = ticksCount ? ticksCount - 1 : result.length - 1;
            if (triedCounts.has(ticksCount)) break;
            triedCounts.add(ticksCount);
            const newScaleTicks = getScaleTicks({scale, ticksCount, dateTimeLabelFormats});
            result = newScaleTicks.map((t) => ({
                x: scale(t as number | Date),
                value: t,
            }));

            availableSpaceForLabel =
                getMinSpaceBetween(result, (d) => d.x) - axis.labels.padding * 2;

            if (result.length > 1) {
                lastMultiTickResult = result;
            }
        }

        // when this is not possible (for example, such values cannot be selected for the logarithmic axis with a small range)
        // just thin out the last result that had multiple ticks
        // For log scales, 1 tick is also a failure: d3 only places ticks at powers of the base,
        // so a sub-decade range legitimately yields 1 tick despite having room for more.
        // For linear scales, 1 tick is a valid result meaning the chart is simply too small.
        const isLogScale = axis.type === 'logarithmic';
        if ((isLogScale ? result.length <= 1 : !result.length) && lastMultiTickResult.length > 1) {
            result = lastMultiTickResult;
            availableSpaceForLabel =
                getMinSpaceBetween(result, (d) => d.x) - axis.labels.padding * 2;
            let delta = 2;
            while (availableSpaceForLabel < labelLineHeight && result.length > 1) {
                result = thinOut(lastMultiTickResult, delta);
                if (result.length > 1) {
                    delta += 1;
                    availableSpaceForLabel =
                        getMinSpaceBetween(result, (d) => d.x) - axis.labels.padding * 2;
                }
            }
        }

        return result;
    }

    if (isBandScale(scale)) {
        const domain = scale.domain();
        const bandWidth = scale.bandwidth();
        const items = domain.map((d) => ({
            x: (scale(d) ?? 0) + bandWidth / 2,
            value: d,
        }));

        if (items.length <= 1) {
            return items;
        }

        let result = [...items];
        let availableSpaceForLabel = Math.abs(result[0].x - result[1].x) - axis.labels.padding * 2;
        let delta = 2;
        while (availableSpaceForLabel < labelLineHeight && result.length > 1) {
            result = thinOut(items, delta);
            if (result.length > 1) {
                delta += 1;
                availableSpaceForLabel =
                    Math.abs(result[0].x - result[1].x) - axis.labels.padding * 2;
            }
        }

        return result;
    }

    return [];
}

export function getXAxisTickValues(args: Parameters<typeof getAutomaticXAxisTickValues>[0]) {
    const explicitValues = getExplicitAxisTickValues({axis: args.axis, scale: args.scale});

    if (explicitValues !== undefined) {
        return explicitValues.map(({position, value}) => ({x: position, value}));
    }

    return getAutomaticXAxisTickValues(args);
}
