import {group} from 'd3-array';

import {DEFAULT_X_TICKS_COUNT} from '../constants';
import type {ChartAxis, ChartSeries, ChartXAxis, ChartYAxis} from '../types';
import {haveSameItems} from '../utils/array';
import {isAxisRelatedSeries} from '../utils/series-type-guards';
import type {ZoomState} from '../zoom/types';

import type {AxisDomainValue, SeriesAxis} from './axis-contract';
import {axisCoordinates, collectAxisDomainValues, getViewportXRange} from './axis-domain';
import {mergeAxisRequirements} from './axis-policies';
import type {AxisRequirements, AxisSeriesGroup} from './axis-policies';
import {getSeriesPlugin} from './seriesRegistry';
import type {RegisteredSeriesPlugin, SeriesRegistry} from './seriesRegistry';
import type {PreparedSeries} from './types';

const scalarAxis: SeriesAxis<ChartSeries | PreparedSeries> = {};

function getSeriesAxis(type: string, direction: 'x' | 'y', registry: SeriesRegistry) {
    const axes = getSeriesPlugin(type, registry).axes;
    if (!axes) {
        return undefined;
    }
    return axes === true ? scalarAxis : (axes[direction] ?? scalarAxis);
}

function getAxisSeriesGroups(
    series: readonly (ChartSeries | PreparedSeries)[],
    direction: 'x' | 'y',
    registry: SeriesRegistry,
): AxisSeriesGroup<ChartSeries | PreparedSeries>[] {
    return Array.from(
        group(series, (item) => item.type),
        ([type, items]) => ({
            series: items,
            axis: getSeriesAxis(type, direction, registry),
            unfilteredData: {},
        }),
    );
}

export interface AxisSeriesData {
    groups: AxisSeriesGroup<ChartSeries | PreparedSeries>[];
    requirements: AxisRequirements;
    hasBaseline: boolean;
    readonly domainValues: AxisDomainValue[];
    getCoordinates(): AxisDomainValue[];
    getCategories(categories: string[]): string[];
    getDefaultTickCount(): number;
}

/** Resolve the policies once per selection. Tick counts and pixel padding still depend on layout. */
export function prepareAxisSeries(
    series: readonly (ChartSeries | PreparedSeries)[],
    direction: 'x' | 'y',
    registry: SeriesRegistry,
    axis?: Pick<ChartAxis, 'type'>,
): AxisSeriesData {
    return prepareAxisGroups(getAxisSeriesGroups(series, direction, registry), direction, axis);
}

function prepareAxisGroups(
    groups: AxisSeriesData['groups'],
    direction: 'x' | 'y',
    axis?: Pick<ChartAxis, 'type'>,
    domainValues?: AxisDomainValue[],
): AxisSeriesData {
    let coordinates: AxisDomainValue[] | undefined;
    let categoryDomain: {source: string[]; values: string[]} | undefined;
    let tickCount: number | undefined;
    return {
        groups,
        requirements: mergeAxisRequirements(groups, direction, axis?.type),
        hasBaseline: groups.some((item) => item.axis?.baseline === 0),
        get domainValues() {
            domainValues ??= collectAxisDomainValues(groups, direction);
            return domainValues;
        },
        getCoordinates() {
            coordinates ??= [...axisCoordinates(groups, direction)];
            return coordinates;
        },
        getCategories(categories) {
            if (categoryDomain?.source !== categories) {
                const visible = new Set(axisCoordinates(groups, direction, categories));
                const filtered = categories.filter((category) => visible.has(category));
                categoryDomain = {
                    source: categories,
                    values: filtered.length ? filtered : categories,
                };
            }
            return categoryDomain.values;
        },
        getDefaultTickCount() {
            if (tickCount === undefined) {
                const distinct = new Set<AxisDomainValue>();
                for (const value of coordinates ?? axisCoordinates(groups, direction)) {
                    distinct.add(value);
                    if (distinct.size === DEFAULT_X_TICKS_COUNT) {
                        break;
                    }
                }
                tickCount = distinct.size;
            }
            return tickCount;
        },
    };
}

interface BoundsGroup {
    series: PreparedSeries[];
    plugin: RegisteredSeriesPlugin;
}

export interface AxisLayoutData {
    x: AxisSeriesData;
    y: AxisSeriesData[];
    /** Scale domains may include hidden series or neighbours used for interpolation. */
    scaleX: AxisSeriesData;
    scaleY: AxisSeriesData[];
    measurements: BoundsGroup[];
    isRangeSlider: boolean;
    hasAxisRelatedSeries: boolean;
}

export interface AxisViewport {
    /** Shapes may include neighbours outside the zoom window for interpolation. */
    series: PreparedSeries[];
    zoomState: Partial<ZoomState>;
}

function getDomainSeries(samples: PreparedSeries[], viewport?: AxisViewport) {
    if (!viewport || samples === viewport.series) {
        return samples;
    }
    // A segment can cross the zoom window without a sample inside. Its neighbours
    // keep the scale defined but must not increase the X tick count.
    let result: PreparedSeries[] | undefined;
    for (const [index, item] of samples.entries()) {
        const shape = viewport.series[index];
        if (
            Array.isArray(item.data) &&
            !item.data.length &&
            Array.isArray(shape?.data) &&
            shape.data.length
        ) {
            result ??= samples.slice();
            result[index] = shape;
        }
    }
    return result ?? samples;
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
    sliderSeries?: PreparedSeries[];
}): AxisLayoutData {
    const {series: samples, registry, xAxis, yAxis = [{}], viewport} = args;
    const isRangeSlider = args.sliderSeries !== undefined;
    const series = getDomainSeries(samples, viewport);
    const visible = series.filter((item) => item.visible);
    const tickSeries = samples === series ? visible : samples.filter((item) => item.visible);
    const x = prepareAxisSeries(tickSeries, 'x', registry, xAxis ?? undefined);
    // The overview keeps its full X domain when legend items are hidden.
    const scaleSeries =
        (!visible.length || isRangeSlider) && visible.length !== series.length ? series : visible;
    const scaleX =
        scaleSeries === tickSeries
            ? x
            : prepareAxisSeries(scaleSeries, 'x', registry, xAxis ?? undefined);
    const assigned = groupByYAxis(series);
    const slider = args.sliderSeries && groupByYAxis(args.sliderSeries);
    const shapes =
        viewport && (viewport.series === series ? assigned : groupByYAxis(viewport.series));
    const xRange = viewport && getViewportXRange(scaleX, xAxis, viewport.zoomState);
    const scaleY: AxisSeriesData[] = [];
    const y: AxisSeriesData[] = [];
    for (const [index, axis] of yAxis.entries()) {
        const items = assigned.get(index) ?? [];
        const selected = items.filter((item) => item.visible);
        const axisSeries = selected.length ? selected : items;
        const scaleGroups = getAxisSeriesGroups(axisSeries, 'y', registry);
        let domain: AxisDomainValue[] | undefined;
        if (shapes && viewport) {
            const shapeSeries = shapes.get(index) ?? [];
            let shapeGroups = scaleGroups;
            if (shapeSeries !== items) {
                const visibleShapes = shapeSeries.filter((item) => item.visible);
                shapeGroups = getAxisSeriesGroups(
                    visibleShapes.length ? visibleShapes : shapeSeries,
                    'y',
                    registry,
                );
            }
            domain = collectAxisDomainValues(shapeGroups, 'y', {
                fallbackGroups: scaleGroups,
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
        const data = prepareAxisGroups(scaleGroups, 'y', axis, domain);
        if (!selected.length) {
            data.requirements.hideGrid = false;
            data.requirements.padding = [];
        }
        scaleY.push(data);
        const rendered = slider?.get(index) ?? [];
        y.push(
            slider && !haveSameItems(rendered, axisSeries)
                ? prepareAxisSeries(rendered, 'y', registry, axis)
                : data,
        );
    }
    const measurements: BoundsGroup[] = [];
    for (const [type, items] of group(args.sliderSeries ?? visible, (item) => item.type)) {
        const plugin = getSeriesPlugin(type, registry);
        if (plugin.measureBounds) {
            measurements.push({series: items, plugin});
        }
    }
    return {
        x,
        y,
        scaleX,
        scaleY,
        measurements,
        isRangeSlider,
        hasAxisRelatedSeries: series.some((item) => isAxisRelatedSeries(item, registry)),
    };
}
