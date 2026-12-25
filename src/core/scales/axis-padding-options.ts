import {extent} from 'd3-array';
import type {AxisDomain, AxisScale} from 'd3-axis';

import type {AxisDomainValue} from '../series/axis-contract';
import type {AxisRequirements} from '../series/axis-policies';
import type {ChartAxis} from '../types';
import {getBandSize} from '../utils/band-size';
import {parseNonNegativeSize} from '../utils/math';

import type {ChartScaleLinear, ChartScaleTime} from './types';

interface DomainPadding {
    minFraction: number;
    maxFraction: number;
}

export function getBandOffsets(
    scale: ChartScaleLinear | ChartScaleTime,
    domain: AxisDomainValue[],
    requirements: AxisRequirements,
) {
    const bandScale = scale as AxisScale<AxisDomain>;
    const shared =
        requirements.bandPadding > 0 && domain.length > 1
            ? getBandSize({scale: bandScale, domain: domain as AxisDomain[]}) *
              requirements.bandPadding
            : 0;
    let offsetMin = shared;
    let offsetMax = shared;
    for (const {padding, getValues} of requirements.seriesBands) {
        const values = getValues();
        const [min, max] = extent(values);
        if (min === undefined || max === undefined) {
            continue;
        }

        // Other series may already provide some or all of the space at either edge.
        const offset = getBandSize({scale: bandScale, domain: values}) * padding;
        const [start, end] = scale.range();
        offsetMin = Math.max(offsetMin, offset - Math.abs(scale(min) - start));
        offsetMax = Math.max(offsetMax, offset - Math.abs(scale(max) - end));
    }
    return {
        offsetMin,
        offsetMax,
        hasOffset: requirements.bandPadding > 0 || offsetMin > 0 || offsetMax > 0,
    };
}

/** Resolve percentages before band/label offsets and tick rounding. */
export function getDomainPadding(
    axis: Pick<ChartAxis, 'type' | 'padding'>,
    isZoomed = false,
): DomainPadding {
    if (axis.type === 'category') {
        return {minFraction: 0, maxFraction: 0};
    }
    const min = parseNonNegativeSize(axis.padding?.min);
    const max = parseNonNegativeSize(axis.padding?.max);
    return {
        minFraction: !isZoomed && min?.unit === '%' ? min.value / 100 : 0,
        maxFraction: !isZoomed && max?.unit === '%' ? max.value / 100 : 0,
    };
}

/** Extrapolate a logarithmic endpoint using the initial scale's pixel range. */
function getLogarithmicPaddedValue(
    scale: ChartScaleLinear | ChartScaleTime,
    offset: number,
    side: 'min' | 'max',
) {
    const domain = scale.domain().map(Number);
    const range = scale.range();
    const span = Math.abs(range[1] - range[0]);
    const index = side === 'min' ? 0 : 1;
    if (!span || !offset || Number.isNaN(offset) || domain[0] === domain[1]) {
        return domain[index];
    }

    const logSpan = Math.log(domain[1]) - Math.log(domain[0]);
    const expansion = (Math.abs(offset) / span) * logSpan;
    const value = Math.log(domain[index]) + (side === 'min' ? -expansion : expansion);
    // Keep even excessive percentage requests positive and finite.
    return Math.exp(
        Math.max(Math.log(Number.MIN_VALUE), Math.min(Math.log(Number.MAX_VALUE), value)),
    );
}

/** Back off only percentage requests when their expansion cannot be represented by the scale. */
export function getPaddedDomain(args: {
    scale: ChartScaleLinear | ChartScaleTime;
    /** Bounds before a datetime scale truncates fractional milliseconds. */
    domain: [number, number];
    type: ChartAxis['type'];
    padding: DomainPadding;
    size: number;
    offsetMin: number;
    offsetMax: number;
    isMinSpecified: boolean;
    isMaxSpecified: boolean;
}): [number, number] {
    const {
        scale,
        domain,
        type,
        padding,
        size,
        offsetMin,
        offsetMax,
        isMinSpecified,
        isMaxSpecified,
    } = args;
    const zero = Number(scale.invert(0));
    // A constant domain has no proportional padding; inversion can introduce rounding drift.
    const isConstantDomain = domain[0] === domain[1];
    let minFraction = isMinSpecified || isConstantDomain ? 0 : padding.minFraction;
    let maxFraction = isMaxSpecified || isConstantDomain ? 0 : padding.maxFraction;
    const candidate = minFraction || maxFraction ? scale.copy() : undefined;
    const range = scale.range();

    while (true) {
        const minOffset = size * minFraction + offsetMin;
        const maxOffset = size * maxFraction + offsetMax;
        let min = domain[0];
        let max = domain[1];
        if (!isMinSpecified) {
            min =
                type === 'logarithmic' && minFraction > 0
                    ? getLogarithmicPaddedValue(scale, minOffset, 'min')
                    : domain[0] - Math.abs(Number(scale.invert(minOffset)) - zero);
        }
        if (!isMaxSpecified) {
            max =
                type === 'logarithmic' && maxFraction > 0
                    ? getLogarithmicPaddedValue(scale, maxOffset, 'max')
                    : domain[1] + Math.abs(Number(scale.invert(maxOffset)) - zero);
        }
        const nextDomain: [number, number] = [min, max];
        // Bar and label offsets also apply when no percentage is requested.
        if (!candidate || (!minFraction && !maxFraction)) {
            return nextDomain;
        }
        candidate.domain(nextDomain);
        const positions = domain.map((value) => candidate(value));
        if (
            nextDomain.every(Number.isFinite) &&
            candidate.domain().every((value) => Number.isFinite(Number(value))) &&
            positions.every(Number.isFinite) &&
            (domain[0] === domain[1] || range[0] === range[1] || positions[0] !== positions[1])
        ) {
            return nextDomain;
        }
        minFraction /= 2;
        maxFraction /= 2;
    }
}

/** Percentages have already been applied by the scale builder. */
export function getVisualPadding(value: string | number | undefined) {
    return parseNonNegativeSize(value)?.unit === '%' ? undefined : value;
}
