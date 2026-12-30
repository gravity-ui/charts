import get from 'es-toolkit/compat/get';

import type {ChartAxis} from '../../types';
import type {PreparedAxis, PreparedYAxis} from '../axes/types';

type OptionalNumber = number | undefined;

function getNormilizedMinMax(args: {
    maxValues: OptionalNumber[];
    minValues: OptionalNumber[];
}): OptionalNumber[] {
    const {maxValues, minValues} = args;
    const filteredMaxValues = maxValues.filter((v) => typeof v === 'number');
    const filteredMinValues = minValues.filter((v) => typeof v === 'number');
    const max = filteredMaxValues.length ? Math.max(...filteredMaxValues) : undefined;
    const min = filteredMinValues.length ? Math.min(...filteredMinValues) : undefined;

    return [min, max];
}

export function getMinMaxPropsOrState(args: {
    axis: PreparedAxis | ChartAxis;
    maxValues: OptionalNumber[];
    minValues: OptionalNumber[];
}): [OptionalNumber, OptionalNumber] {
    const {axis, maxValues, minValues} = args;
    const minProps = get(axis, 'min');
    const maxProps = get(axis, 'max');
    const [minState, maxState] = getNormilizedMinMax({maxValues, minValues});
    const min = minState ?? minProps;
    const max = maxState ?? maxProps;

    return [min, max];
}

/**
 * Checks whether a domain represents a single point (when minimum and maximum values are equal).
 *
 * This is necessary for cases where exactly one marker needs to be rendered on an axis.
 * In such cases, it is not allowed to use axis extremums (min/max)
 * that differ from those in the domain, as this can lead to incorrect visualization
 * and scale stretching around a single point.
 */
export function checkIsPointDomain(domain: [number, number]) {
    return domain[0] === domain[1];
}

export function clusterYAxes(yAxes: PreparedYAxis[]): [number, number?][] {
    const clusters: Record<number, number[]> = {};
    yAxes.forEach((axis, index) => {
        (clusters[axis.plotIndex ?? 0] ??= []).push(index);
    });
    return Object.values(clusters).map(([first, second]) =>
        second !== undefined && yAxes[second].position === 'left'
            ? [second, first]
            : [first, second],
    );
}

export function validateArrayData(data: unknown[]) {
    let hasNumberAndNullValues: boolean | undefined;
    let hasOnlyNullValues: boolean | undefined;

    for (const d of data) {
        const isNumber = typeof d === 'number';
        const isNull = d === null;
        hasNumberAndNullValues =
            typeof hasNumberAndNullValues === 'undefined'
                ? isNumber || isNull
                : hasNumberAndNullValues && (isNumber || isNull);
        hasOnlyNullValues =
            typeof hasOnlyNullValues === 'undefined' ? isNull : hasOnlyNullValues && isNull;

        if (!hasNumberAndNullValues) {
            break;
        }
    }

    return {hasNumberAndNullValues, hasOnlyNullValues};
}
