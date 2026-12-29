import React from 'react';

import {group} from 'd3-array';
import type {Dispatch} from 'd3-dispatch';

import type {PreparedSplit} from '~core/layout/split-types';
import type {ChartScale} from '~core/scales/types';
import {getSeriesLayers} from '~core/series/layers';
import {getSeriesPlugin} from '~core/series/seriesRegistry';
import type {RegisteredSeriesPlugin, SeriesRegistry} from '~core/series/seriesRegistry';
import type {PreparedSeries, PreparedSeriesOptions} from '~core/series/types';
import type {ShapeLabels, ShapesBySeriesType} from '~core/shapes/types';
import {getClipPathIdByBounds} from '~core/shapes/utils';
import type {ChartNumberFormat} from '~core/types';
import {getOnlyVisibleSeries} from '~core/utils';
import type {FontResolver} from '~core/utils/font';
import {hasGradient} from '~core/utils/gradient';
import {captureGradient} from '~core/utils/gradient-reference';
import type {GradientGeometry, SeriesGradientState} from '~core/utils/gradient-reference';
import type {ZoomState} from '~core/zoom/types';

import type {PreparedXAxis, PreparedYAxis} from '../useAxis/types';

import {SeriesShapes} from './SeriesShapes';
import type {GradientLayoutReference} from './types';

interface Args {
    registry?: SeriesRegistry;
    resolveFont?: FontResolver;
    signal?: AbortSignal;
    boundsWidth: number;
    boundsHeight: number;
    clipPathId: string;
    htmlLayout: HTMLElement | null;
    series: PreparedSeries[];
    seriesOptions: PreparedSeriesOptions;
    split: PreparedSplit;
    xAxis: PreparedXAxis | null;
    yAxis: PreparedYAxis[];
    dispatcher?: Dispatch<object>;
    isOutsideBounds?: (x: number, y: number) => boolean;
    isRangeSlider?: boolean;
    xScale?: ChartScale;
    yScale?: (ChartScale | undefined)[];
    zoomState?: Partial<ZoomState>;
    getGradientReference?: () => GradientLayoutReference | Promise<GradientLayoutReference>;
    gradientReference?: GradientLayoutReference;
    chartNumberFormat?: ChartNumberFormat;
}

const gradientStates = new WeakMap<
    GradientLayoutReference,
    Promise<Map<string, SeriesGradientState>>
>();

function captureGradientStates(
    reference: GradientLayoutReference,
    geometry: GradientGeometry[],
    registry?: SeriesRegistry,
) {
    const states = new Map<string, SeriesGradientState>();
    const geometryById = new Map(geometry.map((shape) => [shape.id, shape]));
    for (const item of getOnlyVisibleSeries(reference.series)) {
        if (
            !hasGradient(item) ||
            !getSeriesPlugin(item.type, registry).layers.prepareGradientGeometry ||
            !('yAxis' in item) ||
            !reference.xScale
        ) {
            continue;
        }
        const yScale = reference.yScale?.[item.yAxis];
        if (!yScale) continue;
        const shape = geometryById.get(item.id);
        const context = {
            points: shape?.points ?? [],
            xScale: reference.xScale,
            yScale,
            yAxisTop: reference.split.plots[reference.yAxis[item.yAxis].plotIndex]?.top ?? 0,
        };
        const stroke = captureGradient({
            ...context,
            gradient: 'gradient' in item ? item.gradient : undefined,
            bbox: shape?.strokeBBox ?? null,
        });
        const fill = captureGradient({
            ...context,
            gradient: 'fillGradient' in item ? item.fillGradient : undefined,
            bbox: shape?.fillBBox ?? null,
        });
        states.set(item.id, {stroke, fill});
    }
    return states;
}

function getGradientStates(
    reference: GradientLayoutReference,
    seriesOptions: PreparedSeriesOptions,
    registry?: SeriesRegistry,
) {
    let result = gradientStates.get(reference);
    if (!result) {
        result = (async () => {
            const geometry: GradientGeometry[] = [];
            const series = getOnlyVisibleSeries(reference.series);
            for (const items of group(series, (item) => item.type).values()) {
                const plugin = getSeriesPlugin(items[0].type, registry);
                if (!items.some(hasGradient) || !plugin.layers.prepareGradientGeometry) continue;
                geometry.push(
                    ...(await plugin.layers.prepareGradientGeometry({
                        ...reference,
                        series: items,
                        allSeries: series,
                        seriesOptions,
                    })),
                );
            }
            return captureGradientStates(reference, geometry, registry);
        })();
        gradientStates.set(reference, result);
    }
    return result;
}

function IS_OUTSIDE_BOUNDS() {
    return false;
}

function resolveClipPathId(args: {
    plugin: RegisteredSeriesPlugin;
    clipPathId: string;
    isRangeSlider?: boolean;
    yAxis: PreparedYAxis[];
    zoomState?: Partial<ZoomState>;
}) {
    const {plugin, clipPathId, isRangeSlider, yAxis, zoomState} = args;
    const clip =
        plugin.layers.getClipMode?.({isRangeSlider: Boolean(isRangeSlider), yAxis, zoomState}) ??
        'bounds';
    return clip === false
        ? undefined
        : getClipPathIdByBounds({clipPathId, bounds: clip === 'horizontal' ? clip : undefined});
}

interface LookupBatch {
    type: string;
    items: readonly object[];
    start: number;
    end: number;
}

// Preserve the existing order for tooltip rows and ties by using the layer index as an offset
// in the flat list of shapes. This can insert a batch between shapes from another layer.
function insertLookupBatch(batches: LookupBatch[], index: number, batch: LookupBatch) {
    let offset = index;
    for (let position = 0; position < batches.length; position++) {
        const existing = batches[position];
        if (offset === 0) {
            batches.splice(position, 0, batch);
            return;
        }
        const split = existing.start + offset;
        if (split < existing.end) {
            batches.splice(position, 1, {...existing, end: split}, batch, {
                ...existing,
                start: split,
            });
            return;
        }
        offset -= existing.end - existing.start;
    }
    batches.push(batch);
}

export async function getShapes(args: Args) {
    const {
        signal,
        boundsWidth,
        boundsHeight,
        clipPathId,
        dispatcher,
        htmlLayout,
        isOutsideBounds = IS_OUTSIDE_BOUNDS,
        isRangeSlider,
        series,
        seriesOptions,
        split,
        xAxis,
        xScale,
        yAxis,
        yScale,
        zoomState,
        getGradientReference,
        gradientReference,
        chartNumberFormat,
    } = args;

    if (boundsWidth <= 0 || boundsHeight <= 0) {
        return {
            shapes: [],
            shapesBySeriesType: new Map<string, readonly object[]>(),
            layerIndexes: new Map<string, number>(),
        };
    }

    let visibleSeries = getOnlyVisibleSeries(series);
    const reference =
        gradientReference ??
        (visibleSeries.some(hasGradient) && (zoomState?.x || zoomState?.y)
            ? await getGradientReference?.()
            : undefined);
    if (reference && visibleSeries.some(hasGradient)) {
        const states = await getGradientStates(reference, seriesOptions, args.registry);
        visibleSeries = visibleSeries.map((item) => {
            const gradientState = states.get(item.id);
            return gradientState ? {...item, gradientState} : item;
        });
    }
    const seriesLayers = getSeriesLayers(visibleSeries, (item) => item.id, args.registry);
    const layerIndexes = new Map(
        seriesLayers.flatMap(({series: items}, index) =>
            items.map((item) => [item.id, index] as const),
        ),
    );

    const rendering: Promise<void>[] = [];
    const lookupBatches: LookupBatch[] = [];
    const shapes: React.ReactElement[] = [];
    const layers: ShapeLabels[] = [];
    const preparedGradientGeometry: GradientGeometry[] = [];

    for (let index = seriesLayers.length - 1; index >= 0; index--) {
        const {key: groupKey, series: chartSeries} = seriesLayers[index];
        const seriesType = chartSeries[0].type;
        const plugin = getSeriesPlugin(seriesType, args.registry);

        const {renderData, svgLabels, gradientGeometry} = await plugin.layers.prepareData({
            resolveFont: args.resolveFont,
            series: chartSeries,
            boundsWidth,
            boundsHeight,
            seriesOptions,
            xAxis,
            yAxis,
            xScale,
            yScale,
            split,
            isOutsideBounds,
            isRangeSlider,
            otherLayers: layers,
            allSeries: visibleSeries,
            chartNumberFormat,
        });

        if (gradientGeometry) preparedGradientGeometry.push(...gradientGeometry);
        const isShapeList = Array.isArray(renderData);
        const preparedData = isShapeList ? renderData : [renderData];
        const items = isShapeList ? renderData : renderData.shapes;
        if (preparedData.length === 0) {
            continue;
        }

        const resolvedClipPathId = resolveClipPathId({
            plugin,
            clipPathId,
            isRangeSlider,
            yAxis,
            zoomState,
        });

        let onRenderComplete!: () => void;
        let onRenderError!: (error: unknown) => void;
        rendering.push(
            new Promise<void>((resolve, reject) => {
                onRenderComplete = resolve;
                onRenderError = reject;
            }),
        );
        shapes[index] = (
            <SeriesShapes
                key={groupKey}
                signal={signal}
                onRenderComplete={onRenderComplete}
                onRenderError={onRenderError}
                plugin={plugin}
                isRangeSlider={isRangeSlider}
                renderData={renderData}
                preparedData={preparedData}
                svgLabels={svgLabels}
                boundsWidth={boundsWidth}
                boundsHeight={boundsHeight}
                clipPathId={resolvedClipPathId}
                seriesOptions={seriesOptions}
                dispatcher={dispatcher}
                htmlLayout={htmlLayout}
                namespace={`hover-markers-${groupKey.replace(/[%\s]/g, encodeURIComponent)}`}
            />
        );
        if (items.length) {
            insertLookupBatch(lookupBatches, index, {
                type: seriesType,
                items,
                start: 0,
                end: items.length,
            });
        }
        layers.push(...preparedData);
        if (svgLabels?.length) {
            layers.push({svgLabels: svgLabels, htmlLabels: []});
        }
    }

    if (!reference && !isRangeSlider && getGradientReference && visibleSeries.some(hasGradient)) {
        const fullReference = await getGradientReference();
        const preparedIds = new Set(preparedGradientGeometry.map((item) => item.id));
        if (
            !gradientStates.has(fullReference) &&
            visibleSeries.filter(hasGradient).every((item) => preparedIds.has(item.id))
        ) {
            gradientStates.set(
                fullReference,
                Promise.resolve(
                    captureGradientStates(fullReference, preparedGradientGeometry, args.registry),
                ),
            );
        }
    }
    const groups = new Map<string, object[]>();
    for (const {type, items, start, end} of lookupBatches) {
        let typeItems = groups.get(type);
        if (!typeItems) {
            typeItems = [];
            groups.set(type, typeItems);
        }
        for (let index = start; index < end; index++) typeItems.push(items[index]);
    }
    const shapesBySeriesType: ShapesBySeriesType = groups;
    return {
        shapes,
        shapesBySeriesType,
        layerIndexes,
        rendering: Promise.all(rendering).then(() => undefined),
    };
}
