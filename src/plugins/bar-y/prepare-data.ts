import {ascending, descending, group, sort} from 'd3-array';
import type {ScaleBand, ScaleLinear, ScaleTime} from 'd3-scale';
import get from 'es-toolkit/compat/get';

import type {PreparedXAxis, PreparedYAxis} from '~core/axes/types';
import type {AxisPaddingPoint, MeasureBoundsArgs} from '~core/scales/axis-padding';
import type {ChartScale} from '~core/scales/types';
import {getBarWidthBySeries} from '~core/shapes/bar-width';
import type {ShapeLabels} from '~core/shapes/types';
import {
    filterLayerLabels,
    getHtmlLabelConstraintedPosition,
    getSvgLabelConstraintedPosition,
    isPointDataLabelEnabled,
    shouldPrepareSeriesDataLabels,
} from '~core/utils';
import type {FontResolver} from '~core/utils/font';
import {getFormattedValue} from '~core/utils/format';
import {getPositiveShare} from '~core/utils/percentage';
import {hasOutsideOnlyPlacement, placeRectLabel} from '~core/utils/rect-label-placement';
import {createLabelMeasurer, createLayoutLabelMeasurer} from '~core/utils/text';

import type {LabelData} from '../../types';

import {barYDefaults} from './defaults';
import {getBarYLayout, groupBarYDataByYValue} from './layout';
import type {PreparedBarYSeries} from './prepared-series';
import type {BarYSeriesData} from './public-types';
import type {BarYPluginOptions, BarYShapesArgs, PreparedBarYData} from './types';
import {getBarYRect} from './utils';

interface PrepareBarYDataArgs {
    resolveFont?: FontResolver;
    series: PreparedBarYSeries[];
    seriesOptions: BarYPluginOptions;
    xAxis: PreparedXAxis;
    xScale: ChartScale;
    yAxis: PreparedYAxis[];
    yScale: (ChartScale | undefined)[];
}

interface BarYPreparationItem {
    shape: PreparedBarYData;
    /** Screen coordinates of the segment before pixel-only border and gap adjustments. */
    valueStart: number;
    valueEnd: number;
    /** Allows outside labels at the end of each left- or right-extending stack branch. */
    isStackEnd: boolean;
    /** Screen direction from the segment's base toward its value along the value axis. */
    valueAxisDirection: 'left' | 'right';
}

interface MeasuredBarYLabel {
    content: string;
    width: number;
    height: number;
    hangingOffset: number;
}

interface BarYLabelMeasurements {
    measurer: ReturnType<typeof createLayoutLabelMeasurer>;
    labels: Map<BarYSeriesData, MeasuredBarYLabel>;
}

// Fitting and rendering share one X scale per layout. A new layout measures fresh labels.
const labelsByScale = new WeakMap<
    ChartScale,
    Map<PreparedBarYSeries['dataLabels'], Map<BarYSeriesData, MeasuredBarYLabel>>
>();

function prepareBarYGeometry(args: PrepareBarYDataArgs): BarYPreparationItem[] {
    const {
        series,
        seriesOptions,
        xAxis,
        yAxis,
        xScale,
        yScale: [yScale],
    } = args;

    const options = seriesOptions['bar-y'];
    const {stackGap = barYDefaults.stackGap, dataSorting: sortingOptions} = options ?? {};
    const xLinearScale = xScale as ScaleLinear<number, number>;
    const [rangeStart, rangeEnd] = xLinearScale.range();
    const rangeSpan = rangeEnd - rangeStart;
    const zeroPixel = xAxis.type === 'logarithmic' ? 0 : xLinearScale(0);
    const yLinearScale = yScale as ScaleLinear<number, number> | undefined;

    if (!yLinearScale) {
        return [];
    }

    const comparator = sortingOptions?.direction === 'desc' ? descending : ascending;
    const sortKey = (() => {
        switch (sortingOptions?.key) {
            case 'x': {
                return 'data.x';
            }
            case 'name': {
                return 'series.name';
            }
            default: {
                return undefined;
            }
        }
    })();

    const groupedData = groupBarYDataByYValue(series, yAxis);
    const {bandSize, barGap, barSize, barSlotSize, groupSize} = getBarYLayout({
        groupedData,
        options,
        scale: yScale,
    });

    const widthBySeries = getBarWidthBySeries(series, barSlotSize, groupSize);
    const borderWidthBySeries = new Map(
        series.map((s) => [
            s,
            (widthBySeries.get(s) ?? barSize) > s.borderWidth * 2 ? s.borderWidth : 0,
        ]),
    );

    const categoryDomain =
        yAxis[0].type === 'category' ? new Set((yScale as ScaleBand<string>).domain()) : undefined;
    const result: BarYPreparationItem[] = [];
    Object.entries(groupedData).forEach(([yValue, val]) => {
        let center;

        if (yAxis[0].type === 'category') {
            const bandScale = yScale as ScaleBand<string>;

            if (!categoryDomain?.has(yValue)) {
                return;
            }

            center = (bandScale(yValue) || 0) + bandSize / 2;
        } else {
            const scale = yScale as ScaleLinear<number, number> | ScaleTime<number, number>;
            center = scale(Number(yValue));
        }

        const stacks = Object.values(val);
        const groupedCount = stacks.filter((items) =>
            items.some((item) => item.series.grouping !== false),
        ).length;
        const currentBarHeight = barSize * groupedCount + barGap * Math.max(0, groupedCount - 1);
        let groupedIndex = 0;
        stacks.forEach((measureValues) => {
            const firstItem = measureValues[0];
            const independent = firstItem.series.grouping === false && !firstItem.series.stacking;
            const slotIndex = measureValues.some((item) => item.series.grouping !== false)
                ? groupedIndex++
                : 0;
            const percentStack = measureValues.some((item) => item.series.stacking === 'percent');
            const baseValue = percentStack ? rangeStart : zeroPixel;
            const insetBorder = independent || percentStack;
            const borderSeries =
                firstItem.series.stacking === 'normal' && Number(firstItem.data.x) === 0
                    ? (measureValues.find(({data}) => Number(data.x) !== 0)?.series ??
                      firstItem.series)
                    : firstItem.series;
            const borderOffset = insetBorder ? 0 : (borderWidthBySeries.get(borderSeries) ?? 0);
            let positiveStack = baseValue - borderOffset;
            let negativeStack = baseValue - borderOffset;
            let positiveValueEnd = baseValue;
            let negativeValueStart = baseValue;

            const stackItems: BarYPreparationItem[] = [];
            const sortedData = sortKey
                ? sort(measureValues, (a, b) => comparator(get(a, sortKey), get(b, sortKey)))
                : measureValues;
            const firstNonzeroIndex = sortedData.findIndex(({data}) => Number(data.x) !== 0);

            let lastStackIndex = sortedData.length - 1;
            let percentTotal = 0;
            if (percentStack) {
                for (const [index, item] of sortedData.entries()) {
                    const value = Number(item.data.x);
                    if (Number.isFinite(value) && value > 0) {
                        percentTotal += value;
                        lastStackIndex = index;
                    }
                }
            }

            sortedData.forEach(({data, series: s}, xValueIndex) => {
                if (data.x === null) {
                    return;
                }
                const overlay = s.grouping === false;
                const height = widthBySeries.get(s) ?? barSize;
                const y = overlay
                    ? center - height / 2
                    : center -
                      currentBarHeight / 2 +
                      (barSize + barGap) * slotIndex +
                      (barSize - height) / 2;
                const xValue = Number(data.x);
                const share = percentStack ? getPositiveShare(xValue, percentTotal) : undefined;
                const valueWidth =
                    share === undefined ? xLinearScale(xValue) - baseValue : share * rangeSpan;
                const extendsRight = percentStack ? rangeSpan >= 0 : valueWidth > 0;
                const width = Math.abs(valueWidth + borderOffset);
                const itemStackGap =
                    !independent && stackItems.length && stackGap < width ? stackGap : 0;
                let shapeWidth = width - itemStackGap;
                const seriesBorderWidth = borderWidthBySeries.get(s) ?? 0;
                const borderWidth =
                    (!overlay && !percentStack) || shapeWidth > seriesBorderWidth * 2
                        ? seriesBorderWidth
                        : 0;
                const isFirstInStack =
                    s.stacking === 'normal' ? xValueIndex === firstNonzeroIndex : xValueIndex === 0;
                const isLastStackItem = independent || xValueIndex === lastStackIndex;
                const endAtMax = xValue === 0 ? rangeEnd >= rangeStart : extendsRight;

                let itemX = extendsRight ? positiveStack : negativeStack - width;
                // A reversed percent stack leaves the gap on the right, next to the previous segment.
                if (!percentStack || extendsRight) {
                    itemX += itemStackGap;
                }
                const halfBorder = borderWidth / 2;

                if (insetBorder) {
                    itemX += halfBorder;
                    shapeWidth -= borderWidth;
                } else if (isFirstInStack && extendsRight) {
                    // Bar extends right from base, border extends outward to the
                    // left → shift left by halfBorder to keep the visual left
                    // edge at the zero line.
                    itemX -= halfBorder;
                } else if (isFirstInStack && !extendsRight && xValue !== 0) {
                    // Bar extends left from base, border extends outward to the
                    // right → shift right by halfBorder to keep the visual
                    // right edge at the zero line.
                    itemX += halfBorder;
                }

                const shape: PreparedBarYData = {
                    x: itemX,
                    y: y,
                    width: shapeWidth,
                    height,
                    color: data.color || s.color,
                    borderColor: s.borderColor,
                    borderWidth,
                    opacity: data.opacity ?? s.opacity,
                    data,
                    series: s,
                    percentage: s.stacking === 'percent' ? share : undefined,
                    roundedSide: percentStack && !extendsRight ? 'left' : 'right',
                    borderRadius: isLastStackItem
                        ? Math.min(height, shapeWidth / 2, s.borderRadius)
                        : 0,
                };
                const item: BarYPreparationItem = {
                    shape,
                    valueStart: extendsRight ? positiveValueEnd : negativeValueStart + valueWidth,
                    valueEnd: extendsRight ? positiveValueEnd + valueWidth : negativeValueStart,
                    isStackEnd: independent,
                    valueAxisDirection: endAtMax ? 'right' : 'left',
                };

                stackItems.push(item);

                if (independent || (s.stacking === 'normal' && xValue === 0)) {
                    return;
                }

                if (extendsRight) {
                    positiveStack += width;
                    positiveValueEnd += valueWidth;
                } else {
                    negativeStack -= width;
                    negativeValueStart += valueWidth;
                }
            });

            let lastRightItem: BarYPreparationItem | undefined;
            let lastLeftItem: BarYPreparationItem | undefined;
            for (const item of stackItems) {
                if (item.shape.width <= 0 || Number(item.shape.data.x) === 0) {
                    continue;
                }
                if (item.valueAxisDirection === 'right') {
                    lastRightItem = item;
                } else {
                    lastLeftItem = item;
                }
            }
            if (lastRightItem) {
                lastRightItem.isStackEnd = true;
            }
            if (lastLeftItem) {
                lastLeftItem.isStackEnd = true;
            }

            result.push(...stackItems);
        });
    });

    if (series.some((s) => s.grouping === false)) {
        const seriesOrder = new Map(series.map((s, index) => [s, index]));
        result.sort(
            (a, b) =>
                (seriesOrder.get(a.shape.series) ?? 0) - (seriesOrder.get(b.shape.series) ?? 0),
        );
    }

    return result;
}

export function measureBarYBounds(
    args: MeasureBoundsArgs<PreparedBarYSeries, BarYPluginOptions>,
): AxisPaddingPoint[] {
    const {series} = args;
    if (!args.expandableAxes.x) {
        return [];
    }
    const outsideLabels = new Set(
        series
            .filter(
                (item) =>
                    !item.dataLabels.inside &&
                    (!item.dataLabels.placement ||
                        hasOutsideOnlyPlacement(item.dataLabels.placement)) &&
                    shouldPrepareSeriesDataLabels(item),
            )
            .map((item) => item.dataLabels),
    );
    if (!outsideLabels.size) {
        return [];
    }
    const [yScale] = args.yScale;
    if (!yScale) {
        return [];
    }

    const xMin = Math.min(...args.xScale.range());
    const xMax = Math.max(...args.xScale.range());
    const yMin = Math.min(...yScale.range());
    const yMax = Math.max(...yScale.range());
    if (xMax - xMin <= 1 || yMax <= yMin) {
        return [];
    }

    const measurements = new Map<PreparedBarYSeries['dataLabels'], BarYLabelMeasurements>();
    const bounds: AxisPaddingPoint[] = [];
    try {
        for (const {shape, valueAxisDirection, valueStart, valueEnd} of prepareBarYGeometry({
            ...args,
            series,
            seriesOptions: args.seriesOptions ?? {},
        })) {
            const {data, series: item} = shape;
            const {dataLabels} = item;
            if (!outsideLabels.has(dataLabels) || !isPointDataLabelEnabled({data, series: item})) {
                continue;
            }

            const rect = getBarYRect(shape);
            if (rect.y + rect.height <= yMin || rect.y >= yMax) {
                continue;
            }
            // The default placement follows the right edge, even for bars extending to the left.
            const onRight = !dataLabels.placement || valueAxisDirection === 'right';
            const x = onRight ? valueEnd : valueStart;
            if (!Number.isFinite(x) || x < xMin - 0.5 || x > xMax + 0.5) {
                continue;
            }

            let entry = measurements.get(dataLabels);
            if (!entry) {
                entry = {
                    measurer: createLayoutLabelMeasurer({
                        style: dataLabels.style,
                        html: dataLabels.html,
                        resolveFont: args.resolveFont,
                    }),
                    labels: new Map(),
                };
                measurements.set(dataLabels, entry);
            }
            const content = getFormattedValue({
                value: data.label ?? data.x,
                format: dataLabels.format,
                context: {data, percentage: undefined},
            });
            const size = entry.measurer.measure(content);
            entry.labels.set(data, {content, ...size});
            const labelSpace = size.width + dataLabels.padding;
            const hiddenForHeight =
                dataLabels.placement &&
                dataLabels.placementFallback === 'hide' &&
                size.height > yMax - yMin;
            if (!size.width || hiddenForHeight) {
                continue;
            }

            // Border and stack gap offsets stay in pixels when the domain expands.
            const offset = onRight ? rect.x + rect.width - x : x - rect.x;
            const extent = labelSpace + offset;
            if (extent >= xMax - xMin) {
                continue;
            }
            bounds.push({
                x,
                y: 0,
                yAxis: 0,
                left: onRight ? 0 : extent,
                right: onRight ? extent : 0,
                top: 0,
                bottom: 0,
                optional: true,
            });
        }
    } finally {
        for (const {measurer} of measurements.values()) {
            measurer.dispose();
        }
    }
    labelsByScale.set(
        args.xScale,
        new Map(Array.from(measurements, ([settings, {labels}]) => [settings, labels])),
    );
    return bounds;
}

export async function prepareBarYData(
    args: PrepareBarYDataArgs & {boundsWidth: number; boundsHeight: number},
): Promise<BarYShapesArgs> {
    const {boundsWidth, boundsHeight} = args;
    const result = prepareBarYGeometry(args);
    const svgLabels: LabelData[] = [];
    const htmlLabels: BarYShapesArgs['htmlLabels'] = [];

    const measurements = labelsByScale.get(args.xScale);
    const measureLabel = createLabelMeasurer({resolveFont: args.resolveFont});
    for (let i = 0; i < result.length; i++) {
        const {shape: prepared, valueAxisDirection, isStackEnd} = result[i];

        const dataLabels = prepared.series.dataLabels;
        const anchor = getBarYRect(prepared);
        const isBarOutsideBounds =
            anchor.x + anchor.width <= 0 ||
            anchor.x >= boundsWidth ||
            anchor.y + anchor.height <= 0 ||
            anchor.y >= boundsHeight;
        if (dataLabels.placement && isBarOutsideBounds && Number(prepared.data.x) !== 0) {
            continue;
        }
        if (isPointDataLabelEnabled({data: prepared.data, series: prepared.series})) {
            const data = prepared.data;
            const measured = measurements?.get(dataLabels)?.get(data);
            const content =
                measured?.content ??
                getFormattedValue({
                    value: data.label ?? data.x,
                    format: dataLabels.format,
                    context: {data, percentage: prepared.percentage},
                });

            const {width, height, hangingOffset} =
                measured ?? (await measureLabel(content, dataLabels.style, dataLabels.html));
            let position: {x: number; y: number};
            if (dataLabels.placement) {
                const placed = placeRectLabel({
                    anchor,
                    bounds: {x: 0, y: 0, width: boundsWidth, height: boundsHeight},
                    size: {width, height},
                    axis: 'x',
                    endAtMax: valueAxisDirection === 'right',
                    padding: dataLabels.padding,
                    positions: dataLabels.placement,
                    allowOutside:
                        isStackEnd ||
                        !prepared.series.stacking ||
                        hasOutsideOnlyPlacement(dataLabels.placement),
                    fallback: dataLabels.placementFallback,
                });
                if (!placed) {
                    continue;
                }
                position = {x: placed.x, y: placed.y + (dataLabels.html ? 0 : hangingOffset)};
            } else {
                const x = dataLabels.inside
                    ? prepared.x + prepared.width / 2 - width / 2
                    : prepared.x + prepared.width + dataLabels.padding;
                const y = prepared.y + prepared.height / 2;
                position = dataLabels.html
                    ? getHtmlLabelConstraintedPosition({
                          boundsHeight,
                          boundsWidth,
                          height,
                          width,
                          x,
                          y: y - height / 2,
                      })
                    : getSvgLabelConstraintedPosition({
                          boundsHeight,
                          boundsWidth,
                          height,
                          width,
                          x,
                          y,
                          hangingOffset,
                      });
            }

            if (dataLabels.html) {
                htmlLabels.push({
                    hoverKey: prepared.series.id,
                    series: prepared.series,
                    content,
                    size: {width, height},
                    style: dataLabels.style,
                    ...position,
                });
            } else {
                svgLabels.push({
                    size: {width, height, hangingOffset},
                    series: prepared.series,
                    style: dataLabels.style,
                    text: content,
                    textAnchor: 'start',
                    ...position,
                });
            }
        }
    }

    return {
        shapes: result.map((item) => item.shape),
        svgLabels,
        htmlLabels,
        markers: [],
        getHoverMarkers: () => [],
        annotations: [],
    };
}

export function filterBarYDataLabels(
    data: BarYShapesArgs,
    otherLayers: ShapeLabels[],
): BarYShapesArgs {
    if (!data.svgLabels.length && !data.htmlLabels.length) {
        return data;
    }

    const series = [...new Set(data.shapes.map((shape) => shape.series))];
    const svgLabelsBySeries = group(data.svgLabels, (label) => label.series);
    const htmlLabelsBySeries = group(data.htmlLabels, (label) => label.series);

    const filtered = filterLayerLabels(
        series.map((item) => ({
            series: item,
            svgLabels: svgLabelsBySeries.get(item) ?? [],
            htmlLabels: htmlLabelsBySeries.get(item) ?? [],
        })),
        otherLayers,
    );

    return {
        ...data,
        svgLabels: filtered.flatMap((item) => item.svgLabels),
        htmlLabels: filtered.flatMap((item) => item.htmlLabels),
    };
}
