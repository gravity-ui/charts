import {extent} from 'd3-array';
import get from 'es-toolkit/compat/get';

import {getDatetimeDomain} from '../scales/datetime-domain';
import type {ChartSeries, ChartXAxis} from '../types';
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

/** Coordinates for category selection and tick counts, independent of stacks and geometry extents. */
export function collectAxisCoordinateValues<TSeries>(
    groups: readonly AxisSeriesGroup<TSeries>[],
    direction: 'x' | 'y',
    categories?: readonly string[],
): AxisDomainValue[] {
    const values: AxisDomainValue[] = [];
    for (const group of groups) {
        if (!group.axis) {
            continue;
        }
        const contribution = getAxisData(group, direction)?.values;
        if (contribution) {
            for (const value of contribution) {
                values.push(value);
            }
        } else {
            for (const item of group.series) {
                const data: unknown = get(item, 'data');
                if (!Array.isArray(data)) {
                    continue;
                }
                for (const point of data as readonly (ScalarAxisPoint | undefined)[]) {
                    const value = point?.[direction];
                    values.push(
                        categories && typeof value !== 'number' && typeof value !== 'string'
                            ? point?.category || undefined
                            : value,
                    );
                }
            }
        }
    }
    if (!categories) {
        return values;
    }
    return values.map((value) => {
        const category = typeof value === 'number' ? categories[value] : value;
        if (category === undefined || category === null) {
            throw new Error('It seems you are trying to get non-existing category value');
        }
        return category;
    });
}

export function collectAxisDomainValues(
    groups: readonly AxisSeriesGroup<ChartSeries | PreparedSeries>[],
    axis: 'x' | 'y',
    options?: DomainOptions,
): AxisDomainValue[] {
    const values: AxisDomainValue[] = [];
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
        let contribution =
            axisData?.domainValues ?? (fallbackGroups ? undefined : axisData?.values);
        if (contribution === undefined) {
            const fallback = fallbackByType
                ? (fallbackByType.get(items[0].type) ?? {series: [], axis: seriesAxis})
                : group;
            contribution = collectAxisCoordinateValues([fallback], axis);
        }
        for (const value of contribution) {
            values.push(value);
        }
    }

    return [...new Set(axis === 'x' ? values.filter((value) => value !== null) : values)];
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
