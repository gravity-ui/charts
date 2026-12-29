import {group} from 'd3-array';

import type {ChartAxis, ChartSeries, ChartXAxis, ChartYAxis} from '../types';
import type {UnknownSeries} from '../utils/series-type-guards';
import type {ZoomState} from '../zoom/types';

import type {AxisDomainValue, SeriesAxis} from './axis-contract';
import type {DomainOptions} from './axis-domain';
import {
    collectAxisCoordinateValues,
    collectAxisDomainValues,
    getViewportXRange,
} from './axis-domain';
import {mergeAxisRequirements} from './axis-policies';
import type {AxisRequirements, AxisSeriesGroup} from './axis-policies';
import {getSeriesPlugin} from './seriesRegistry';
import type {RegisteredSeriesPlugin, SeriesRegistry} from './seriesRegistry';
import type {PreparedSeries} from './types';

const scalarAxis: SeriesAxis<ChartSeries | PreparedSeries> = {};

function getSeriesAxis(series: {type: string}, direction: 'x' | 'y', registry: SeriesRegistry) {
    const axes = getSeriesPlugin(series.type, registry).axes;
    if (!axes) {
        return undefined;
    }
    return axes === true ? scalarAxis : (axes[direction] ?? scalarAxis);
}

function getAxisSeriesGroups(
    series: readonly UnknownSeries[],
    direction: 'x' | 'y',
    registry: SeriesRegistry,
): AxisSeriesGroup<ChartSeries | PreparedSeries>[] {
    return Array.from(
        group(series, (item) => item.type),
        ([, items]) => ({
            series: items as (ChartSeries | PreparedSeries)[],
            axis: getSeriesAxis(items[0], direction, registry),
        }),
    );
}

/** Merge plugin contributions without changing group order or point values. */
export function getAxisDomainValues(
    series: readonly UnknownSeries[],
    axis: 'x' | 'y',
    {registry, ...options}: DomainOptions & {registry: SeriesRegistry},
): AxisDomainValue[] {
    return collectAxisDomainValues(getAxisSeriesGroups(series, axis, registry), axis, options);
}

export interface AxisSeriesData {
    groups: AxisSeriesGroup<ChartSeries | PreparedSeries>[];
    requirements: AxisRequirements;
    hasBaseline: boolean;
    viewportDomain?: AxisDomainValue[];
    readonly domainValues: AxisDomainValue[];
    getCoordinates(categories?: readonly string[]): AxisDomainValue[];
}

/** Resolve the policies once per selection. Tick counts and pixel padding still depend on layout. */
export function prepareAxisSeries(
    series: (ChartSeries | PreparedSeries)[],
    direction: 'x' | 'y',
    registry: SeriesRegistry,
    axis?: Pick<ChartAxis, 'type'>,
    domainValues?: AxisDomainValue[],
): AxisSeriesData {
    const groups = getAxisSeriesGroups(series, direction, registry);
    let coordinates: AxisDomainValue[] | undefined;
    return {
        groups,
        requirements: mergeAxisRequirements(groups, direction, axis?.type),
        hasBaseline: groups.some((item) => item.axis?.baseline === 0),
        viewportDomain: domainValues,
        get domainValues() {
            domainValues ??= collectAxisDomainValues(groups, direction);
            return domainValues;
        },
        getCoordinates(categories) {
            if (categories) {
                return collectAxisCoordinateValues(groups, direction, categories);
            }
            coordinates ??= collectAxisCoordinateValues(groups, direction);
            return coordinates;
        },
    };
}

interface BoundsGroup {
    series: PreparedSeries[];
    measureBounds: NonNullable<RegisteredSeriesPlugin['measureBounds']>;
}

export interface AxisLayoutData {
    x: AxisSeriesData;
    y: AxisSeriesData[];
    /** Scale domains may include hidden series, unlike the visible groups used for labels. */
    scaleX: AxisSeriesData;
    scaleY: AxisSeriesData[];
    measurements: BoundsGroup[];
    hasAxisRelatedSeries: boolean;
}

export interface AxisViewport {
    /** Shapes may include neighbours outside the zoom window for interpolation. */
    series: PreparedSeries[];
    zoomState: Partial<ZoomState>;
}

function groupByYAxis(series: PreparedSeries[]) {
    return group(series, (item) => ('yAxis' in item ? (item.yAxis ?? 0) : 0));
}

export function prepareAxisLayoutData(args: {
    registry: SeriesRegistry;
    series: PreparedSeries[];
    xAxis?: Pick<ChartXAxis, 'type' | 'categories' | 'timestamps'> | null;
    yAxis?: Pick<ChartYAxis, 'type' | 'categories'>[];
    viewport?: AxisViewport;
    isRangeSlider?: boolean;
    seriesToMeasure?: PreparedSeries[];
}): AxisLayoutData {
    const {series, registry, xAxis, yAxis = [{}], viewport} = args;
    const visible = series.filter((item) => item.visible);
    const x = prepareAxisSeries(visible, 'x', registry, xAxis ?? undefined);
    // The overview keeps its full X domain when legend items are hidden.
    const scaleX =
        (!visible.length || args.isRangeSlider) && visible.length !== series.length
            ? prepareAxisSeries(series, 'x', registry, xAxis ?? undefined)
            : x;
    const assigned = groupByYAxis(series);
    const shapes =
        viewport && (viewport.series === series ? assigned : groupByYAxis(viewport.series));
    const xRange = viewport && getViewportXRange(scaleX, xAxis, viewport.zoomState);
    const scaleY: AxisSeriesData[] = [];
    const y: AxisSeriesData[] = [];
    for (const [index, axis] of yAxis.entries()) {
        const items = assigned.get(index) ?? [];
        const selected = items.filter((item) => item.visible);
        let domain: AxisDomainValue[] | undefined;
        if (shapes && viewport) {
            const shapeSeries = shapes.get(index) ?? [];
            const visibleShapes =
                shapeSeries === items ? selected : shapeSeries.filter((item) => item.visible);
            domain = getAxisDomainValues(visibleShapes.length ? visibleShapes : shapeSeries, 'y', {
                registry,
                fallbackSeries: selected.length ? selected : items,
                viewport: {
                    x: {
                        type: xAxis?.type ?? 'linear',
                        range: xRange,
                        categories: xAxis?.categories,
                    },
                    y: {
                        type: axis.type ?? 'linear',
                        range: viewport.zoomState.y?.[index],
                        categories: axis.categories,
                    },
                },
            });
        }
        const data = prepareAxisSeries(selected, 'y', registry, axis, domain);
        y.push(data);
        // Keep the grid when the legend hides every series assigned to this axis.
        scaleY.push(
            !selected.length && items.length
                ? prepareAxisSeries(items, 'y', registry, axis, domain)
                : data,
        );
    }
    const measurements: BoundsGroup[] = [];
    for (const [type, items] of group(args.seriesToMeasure ?? visible, (item) => item.type)) {
        const {measureBounds} = getSeriesPlugin(type, registry);
        if (measureBounds) {
            measurements.push({series: items, measureBounds});
        }
    }
    return {
        x,
        y,
        scaleX,
        scaleY,
        measurements,
        hasAxisRelatedSeries: series.some((item) =>
            Boolean(getSeriesPlugin(item.type, registry).axes),
        ),
    };
}
