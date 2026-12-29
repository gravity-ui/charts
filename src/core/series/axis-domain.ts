import {extent} from 'd3-array';
import get from 'es-toolkit/compat/get';

import {getDatetimeDomain} from '../scales/datetime-domain';
import type {ChartSeries, ChartXAxis} from '../types';
import type {ZoomState} from '../zoom/types';

import type {AxisDomainValue, DomainViewport} from './axis-contract';
import type {AxisSeriesData} from './axis-data';
import type {AxisSeriesGroup} from './axis-policies';
import type {PreparedSeries} from './types';

export interface DomainOptions {
    viewport?: DomainViewport;
    fallbackGroups?: readonly AxisSeriesGroup<ChartSeries | PreparedSeries>[];
}

interface ScalarAxisPoint {
    x?: AxisDomainValue;
    y?: AxisDomainValue;
    category?: string;
}

/** Coordinates for category selection and tick counts, independent of stacks and geometry extents. */
export function collectAxisCoordinateValues<TSeries>(
    groups: readonly AxisSeriesGroup<TSeries>[],
    direction: 'x' | 'y',
    categories?: readonly string[],
): AxisDomainValue[] {
    const values: AxisDomainValue[] = [];
    for (const {series: items, axis} of groups) {
        if (!axis) {
            continue;
        }
        const contribution = axis.getData?.({series: items, axis: direction})?.values;
        if (contribution) {
            for (const value of contribution) {
                values.push(value);
            }
        } else {
            for (const item of items) {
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
            ? new Map(fallbackGroups.map(({series}) => [series[0]?.type, series]))
            : undefined;
    for (const {series: items, axis: seriesAxis} of groups) {
        if (!seriesAxis || !items.length) {
            continue;
        }
        const axisData = seriesAxis.getData?.({
            series: items,
            axis,
            viewport: options?.viewport,
        });
        const contribution =
            axisData?.domainValues ?? (fallbackGroups ? undefined : axisData?.values);
        if (contribution === undefined) {
            const fallback = fallbackByType ? (fallbackByType.get(items[0].type) ?? []) : items;
            const coordinates = collectAxisCoordinateValues(
                [{series: fallback, axis: seriesAxis}],
                axis,
            );
            for (const value of coordinates) {
                values.push(value);
            }
        } else {
            for (const value of contribution) {
                values.push(value);
            }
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
