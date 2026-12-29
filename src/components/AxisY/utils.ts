import type {AxisDomainValue} from '~core/series/axis-contract';
import {getSeriesAxisTicks} from '~core/series/axis-policies';
import type {SeriesRegistry} from '~core/series/seriesRegistry';
import {
    getDomainDataYBySeries,
    getExplicitAxisTickValues,
    getMinSpaceBetween,
    getTicksCountByPixelInterval,
    isBandScale,
    thinOut,
} from '~core/utils';

import type {ChartScale, PreparedAxis, PreparedSeries} from '../../hooks';

export function getAutomaticTickValues({
    registry,
    scale,
    axis,
    labelLineHeight,
    series,
    domainValues,
}: {
    scale: ChartScale;
    axis: PreparedAxis;
    labelLineHeight: number;
    registry?: SeriesRegistry;
    series: PreparedSeries[];
    domainValues?: AxisDomainValue[];
}) {
    if ('ticks' in scale && typeof scale.ticks === 'function') {
        const range = scale.range();
        const height = Math.abs(range[0] - range[1]);
        if (!height) {
            return [];
        }

        const getScaleTicks = () => {
            const count = getTicksCountByPixelInterval({axis, axisWidth: height});
            const request = getSeriesAxisTicks(series, 'y', {
                registry,
                getValues: () =>
                    domainValues ?? axis.domainValues ?? getDomainDataYBySeries(series, registry),
                count,
            });
            return request.values ? [...request.values] : scale.ticks(request.count ?? count);
        };

        const scaleTicks = getScaleTicks();

        const originalTickValues = scaleTicks.map((t) => ({
            y: scale(t),
            value: t,
        }));

        if (originalTickValues.length <= 1) {
            return originalTickValues;
        }

        // first, we try to draw "beautiful" tick values
        let result = originalTickValues;
        let availableSpaceForLabel =
            getMinSpaceBetween(result, (d) => d.y) - axis.labels.padding * 2;
        let ticksCount = result.length - 1;
        let lastMultiTickResult = result;
        const triedCounts = new Set<number>();
        while (availableSpaceForLabel < labelLineHeight && result.length > 1) {
            ticksCount = ticksCount ? ticksCount - 1 : result.length - 1;
            if (triedCounts.has(ticksCount)) break;
            triedCounts.add(ticksCount);
            const newScaleTicks = scale.ticks(ticksCount);
            result = newScaleTicks.map((t) => ({
                y: scale(t),
                value: t,
            }));

            availableSpaceForLabel =
                getMinSpaceBetween(result, (d) => d.y) - axis.labels.padding * 2;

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
                getMinSpaceBetween(result, (d) => d.y) - axis.labels.padding * 2;
            let delta = 2;
            while (availableSpaceForLabel < labelLineHeight && result.length > 1) {
                result = thinOut(lastMultiTickResult, delta);
                if (result.length > 1) {
                    delta += 1;
                    availableSpaceForLabel =
                        getMinSpaceBetween(result, (d) => d.y) - axis.labels.padding * 2;
                }
            }
        }

        return result;
    }

    if (isBandScale(scale)) {
        const domain = scale.domain();
        const bandWidth = scale.bandwidth();
        const items = domain.map((d) => ({
            y: (scale(d) ?? 0) + bandWidth / 2,
            value: d,
        }));

        if (items.length <= 1) {
            return items;
        }

        let result = [...items];
        let availableSpaceForLabel = Math.abs(result[0].y - result[1].y) - axis.labels.padding * 2;
        let delta = 2;
        while (availableSpaceForLabel < labelLineHeight && result.length > 1) {
            result = thinOut(items, delta);
            if (result.length > 1) {
                delta += 1;
                availableSpaceForLabel = result[0].y - result[1].y - axis.labels.padding * 2;
            }
        }

        return result;
    }

    return [];
}

export function getTickValues(args: Parameters<typeof getAutomaticTickValues>[0]) {
    const explicitValues = getExplicitAxisTickValues({axis: args.axis, scale: args.scale});

    if (explicitValues !== undefined) {
        return explicitValues.map(({position, value}) => ({y: position, value}));
    }

    return getAutomaticTickValues(args);
}
