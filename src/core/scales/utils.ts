import {group} from 'd3-array';
import get from 'es-toolkit/compat/get';

import type {AxisSeriesData} from '~core/series/axis-data';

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
    const plots = group(yAxes.keys(), (index) => yAxes[index].plotIndex ?? 0);
    return Array.from(plots.values(), (indices) => {
        const primary = indices.find((index) => yAxes[index].position === 'left') ?? indices[0];
        return [primary, indices.find((index) => index !== primary)];
    });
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

export function filterCategoriesByVisibleSeries(args: {
    categories: string[];
    series: AxisSeriesData;
}) {
    const {categories, series} = args;
    const visibleCategories = new Set(series.getCoordinates(categories));
    const filteredCategories = categories.filter((c) => visibleCategories.has(c));

    return filteredCategories.length > 0 ? filteredCategories : categories;
}
