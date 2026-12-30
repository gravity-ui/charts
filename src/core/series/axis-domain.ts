import {extent} from 'd3-array';
import get from 'es-toolkit/compat/get';

import {getDatetimeDomain} from '../scales/datetime-domain';
import type {ChartSeries, ChartXAxis} from '../types';
import {haveSameItems} from '../utils/array';
import type {ZoomState} from '../zoom/types';

import type {AxisDomainValue, DomainViewport} from './axis-contract';
import type {AxisSeriesData} from './axis-data';
import type {AxisSeriesGroup} from './axis-policies';
import type {PreparedSeries} from './types';

interface DomainOptions {
    viewport?: DomainViewport;
    fallbackGroups?: readonly AxisSeriesGroup<ChartSeries | PreparedSeries>[];
}

interface ScalarAxisPoint {
    x?: AxisDomainValue;
    y?: AxisDomainValue;
    category?: string;
}

function getAxisData<TSeries>(
    group: AxisSeriesGroup<TSeries>,
    axis: 'x' | 'y',
    viewport?: DomainViewport,
) {
    const {series, axis: policy, unfilteredData} = group;
    if (!policy?.getData) {
        return undefined;
    }
    if (viewport || !unfilteredData) {
        return policy.getData({series, axis, viewport});
    }
    unfilteredData[axis] ??= policy.getData({series, axis}) ?? {};
    return unfilteredData[axis];
}

function* scalarCoordinates<TSeries>(
    series: readonly TSeries[],
    direction: 'x' | 'y',
    useCategory = false,
) {
    for (const item of series) {
        const data: unknown = get(item, 'data');
        if (!Array.isArray(data)) {
            continue;
        }
        for (const point of data as readonly (ScalarAxisPoint | undefined)[]) {
            const value = point?.[direction];
            yield useCategory && typeof value !== 'number' && typeof value !== 'string'
                ? point?.category || undefined
                : value;
        }
    }
}

export function* axisCoordinates<TSeries>(
    groups: readonly AxisSeriesGroup<TSeries>[],
    direction: 'x' | 'y',
    categories?: readonly string[],
) {
    for (const group of groups) {
        if (!group.axis) {
            continue;
        }
        const values =
            getAxisData(group, direction)?.values ??
            scalarCoordinates(group.series, direction, Boolean(categories));
        if (!categories) {
            yield* values;
            continue;
        }
        for (const value of values) {
            const category = typeof value === 'number' ? categories[value] : value;
            if (category === undefined || category === null) {
                throw new Error('It seems you are trying to get non-existing category value');
            }
            yield category;
        }
    }
}

function samePoints(
    a: readonly (ChartSeries | PreparedSeries)[],
    b: readonly (ChartSeries | PreparedSeries)[],
) {
    return (
        a.length === b.length &&
        a.every(({data}, i) => {
            const other = b[i].data;
            return Array.isArray(data) && Array.isArray(other)
                ? haveSameItems(data, other)
                : data === other;
        })
    );
}

export function collectAxisDomainValues(
    groups: readonly AxisSeriesGroup<ChartSeries | PreparedSeries>[],
    axis: 'x' | 'y',
    options?: DomainOptions,
): AxisDomainValue[] {
    const values = new Set<AxisDomainValue>();
    const fallbackGroups = options?.fallbackGroups;
    const fallbackByType =
        fallbackGroups && fallbackGroups !== groups
            ? new Map(fallbackGroups.map((group) => [group.series[0]?.type, group]))
            : undefined;
    for (const group of groups) {
        const {series: items, axis: seriesAxis} = group;
        if (!seriesAxis || !items.length) {
            continue;
        }
        const axisData = getAxisData(group, axis, options?.viewport);
        const samples = fallbackByType?.get(items[0].type);
        let coordinates = axisData?.values;
        if (
            !axisData?.domainValues &&
            coordinates &&
            samples &&
            !samePoints(items, samples.series)
        ) {
            coordinates = getAxisData(samples, axis, options?.viewport)?.values;
        }
        const contribution =
            axisData?.domainValues ??
            coordinates ??
            scalarCoordinates(samples?.series ?? items, axis);
        for (const value of contribution) {
            if (axis !== 'x' || value !== null) {
                values.add(value);
            }
        }
    }

    return [...values];
}

/** Match the effective X window used to project the visible Y domain. */
export function getViewportXRange(
    data: AxisSeriesData,
    xAxis: Pick<ChartXAxis, 'type' | 'timestamps'> | null | undefined,
    zoomState: Partial<ZoomState>,
) {
    let xRange = zoomState.x;
    if (xRange && xAxis?.type !== 'category') {
        const {requirements} = data;
        if (
            xAxis?.type === 'datetime' ||
            (requirements.centerSingleValue && !requirements.fixedDomain)
        ) {
            const values =
                (xAxis?.type === 'datetime' ? xAxis.timestamps : undefined) ?? data.domainValues;
            if (values.length) {
                const domain = extent(values as number[]) as [number, number];
                if (xAxis?.type === 'datetime') {
                    xRange = getDatetimeDomain(domain, xRange[0], xRange[1]);
                } else if (domain[0] === domain[1]) {
                    // A centered X domain uses neighbor-based projection; preserve its sample Y domain.
                    xRange = domain;
                }
            }
        }
    }

    return xRange;
}
