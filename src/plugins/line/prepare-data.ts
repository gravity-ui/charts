import type {CurveFactory} from 'd3-shape';

import type {PreparedXAxis, PreparedYAxis} from '~core/axes/types';
import type {PreparedSplit} from '~core/layout/split-types';
import type {ChartScale} from '~core/scales/types';
import type {PreparedSeriesPeer} from '~core/series/plugin';
import {prepareAnnotation} from '~core/series/prepare-annotation';
import {buildHoverMarkerGetter, getMarkerFill} from '~core/shapes/marker';
import type {ShapeLabels} from '~core/shapes/types';
import {getXValue, getYValue, markHiddenPointsOutOfYRange} from '~core/shapes/utils';
import {shouldPrepareSeriesDataLabels} from '~core/utils/data-labels';
import type {FontResolver} from '~core/utils/font';
import {getGradientBBox, setGradientPointFills} from '~core/utils/gradient';
import {applyCapturedPointColors, prepareGradientCoords} from '~core/utils/gradient-reference';
import {createLabelMeasurer} from '~core/utils/text';

import type {PlacementRect, PlacementSegment} from './auto-placement';
import {
    getLineSegments,
    getObstacleRectsFromLayers,
    needsPlacementChecks,
    placeLineDataLabels,
} from './auto-placement';
import {hasNormalMarker} from './normal-marker';
import {hasSmoothInterpolation} from './path';
import type {PreparedLineSeries} from './prepared-series';
import type {LinePluginOptions, PointData, PreparedLineData} from './types';

function isLabeledLineLayer(layer: ShapeLabels): boolean {
    const layerSeries = (layer as Partial<PreparedLineData>).series;
    return layerSeries?.type === 'line' && shouldPrepareSeriesDataLabels(layerSeries);
}

function getLineCurveFactory(
    series: PreparedLineSeries,
    getCurveFactory: Args['getCurveFactory'],
): CurveFactory | undefined {
    return series.interpolation && series.interpolation.type !== 'linear'
        ? getCurveFactory?.(series.interpolation)
        : undefined;
}

function buildSegmentGetter(
    series: PreparedLineSeries,
    points: PointData[],
    lineWidth: number,
    getCurveFactory: Args['getCurveFactory'],
) {
    let segments: PlacementSegment[] | undefined;
    return () => {
        if (!segments) {
            segments = getLineSegments([
                {curveFactory: getLineCurveFactory(series, getCurveFactory), lineWidth, points},
            ]);
        }
        return segments;
    };
}

// getShapes shares one visible series list across layers for a single preparation.
// Line can place preceding layers' labels again, so reuse sizes only within that pass.
const labelMeasurersByPass = new WeakMap<
    readonly PreparedSeriesPeer[],
    ReturnType<typeof createLabelMeasurer>
>();

interface Args {
    resolveFont?: FontResolver;
    series: PreparedLineSeries[];
    seriesOptions?: LinePluginOptions;
    xAxis: PreparedXAxis;
    xScale: ChartScale;
    yAxis: PreparedYAxis[];
    yScale: (ChartScale | undefined)[];
    split: PreparedSplit;
    isOutsideBounds: (x: number, y: number) => boolean;
    isRangeSlider?: boolean;
    otherLayers?: ShapeLabels[];
    allSeries?: readonly PreparedSeriesPeer[];
    getCurveFactory?: (interpolation?: PreparedLineSeries['interpolation']) => CurveFactory;
}

function projectLinePoints(args: {
    series: PreparedLineSeries;
    xAxis: PreparedXAxis;
    xScale: ChartScale;
    yAxis: PreparedYAxis;
    yScale: ChartScale;
    yAxisTop: number;
}) {
    const {series, xAxis, xScale, yAxis, yScale, yAxisTop} = args;
    const points = series.data.map<PointData>((data) => {
        const y = getYValue({point: data, points: series.data, yAxis, yScale});
        return {
            x: getXValue({point: data, points: series.data, xAxis, xScale}),
            y: y === null ? null : yAxisTop + y,
            color: data.marker?.color ?? data.color,
            data,
            series,
        };
    });
    if (
        yAxis.type !== 'category' &&
        (typeof yAxis.min === 'number' || typeof yAxis.max === 'number') &&
        hasSmoothInterpolation(series)
    ) {
        const [min, max] = yScale.domain().map(Number);
        if (min === max) {
            // A collapsed scale maps out-of-bounds values to its center.
            for (const point of points) {
                if (typeof point.data.y === 'number' && point.data.y !== min) {
                    point.y = null;
                }
            }
        }
    }
    markHiddenPointsOutOfYRange({
        points,
        yScale,
        yAxisTop,
        axisMin: yAxis.min,
        axisMax: yAxis.max,
        getDataY: (point) => point.data.y,
    });
    return points;
}

export function projectLineData(args: Args): PreparedLineData[] {
    const {series, xAxis, yAxis, xScale, yScale, split, isRangeSlider} = args;
    const result: PreparedLineData[] = [];
    for (const s of series) {
        const seriesYAxis = yAxis[s.yAxis];
        const plot = split.plots[seriesYAxis.plotIndex];
        const seriesYScale = yScale[s.yAxis];
        if (!seriesYScale || (plot && plot.height <= 0)) {
            continue;
        }
        const yAxisTop = plot?.top || 0;
        const points = projectLinePoints({
            series: s,
            xAxis,
            xScale,
            yAxis: seriesYAxis,
            yScale: seriesYScale,
            yAxisTop,
        });
        const smooth = (Boolean(s.gradient) || split.plots.length > 1) && hasSmoothInterpolation(s);
        result.push({
            points,
            clipYRange:
                split.plots.length > 1 && plot && smooth
                    ? [plot.top, plot.top + plot.height]
                    : undefined,
            gradientBBox: s.gradient ? getGradientBBox(points, smooth) : null,
            markers: [],
            getSegments: () => [],
            annotations: [],
            getHoverMarkers: () => [],
            svgLabels: [],
            series: s,
            hovered: false,
            active: true,
            id: s.id,
            htmlLabels: [],
            color: s.color,
            lineWidth: (isRangeSlider ? s.rangeSlider.lineWidth : undefined) ?? s.lineWidth,
            dashStyle: s.dashStyle,
            linecap: s.linecap,
            linejoin: s.linejoin,
            interpolation: s.interpolation,
            opacity: (isRangeSlider ? s.rangeSlider.opacity : undefined) ?? s.opacity,
        });
    }
    return result;
}

export const prepareLineData = async (args: Args): Promise<PreparedLineData[]> => {
    const {
        series,
        seriesOptions,
        xAxis,
        yAxis,
        xScale,
        yScale,
        split,
        isOutsideBounds,
        isRangeSlider,
        otherLayers,
        allSeries,
        getCurveFactory,
    } = args;
    const xMax = Math.max(...xScale.range());
    const acc = projectLineData(args);
    for (const item of acc) {
        const s = item.series;
        const seriesYAxis = yAxis[s.yAxis];
        const seriesYScale = yScale[s.yAxis];
        if (!seriesYScale) continue;
        const yAxisTop = split.plots[seriesYAxis.plotIndex]?.top || 0;
        const {points, gradientBBox} = item;
        item.gradientCoords = prepareGradientCoords({
            bbox: gradientBBox,
            gradient: s.gradient,
            state: s.gradientState,
            paint: 'stroke',
            points,
            xScale,
            yScale: seriesYScale,
            yAxisTop,
        });
        setGradientPointFills(points, s.gradient, item.gradientCoords, gradientBBox);
        applyCapturedPointColors(points, s.gradientState, s.gradient, xScale, seriesYScale);
        const annotationOpts = seriesOptions?.line?.annotation;
        const normal = s.marker.states.normal;
        for (const point of points) {
            if (point.data.annotation && !isRangeSlider) {
                point.annotation = await prepareAnnotation({
                    annotation: point.data.annotation,
                    optionsLabel: annotationOpts?.label,
                    optionsPopup: annotationOpts?.popup,
                });
                if (point.x !== null && point.y !== null) {
                    item.annotations.push({annotation: point.annotation, x: point.x, y: point.y});
                }
            }
            if (point.x === null || point.y === null || !hasNormalMarker(point)) {
                continue;
            }
            item.markers.push({
                cx: point.x,
                cy: point.y,
                radius: normal.radius,
                symbolType: normal.symbol,
                fill: getMarkerFill(point, s),
                stroke: normal.borderColor,
                strokeWidth: normal.borderWidth,
                opacity: 1,
                active: true,
                clipped: isOutsideBounds(point.x, point.y),
                series: {id: s.id},
                data: point.data,
            });
        }
        item.getHoverMarkers = buildHoverMarkerGetter(points, s, isOutsideBounds);
        item.getSegments = buildSegmentGetter(s, points, item.lineWidth, getCurveFactory);
    }

    const labeled = isRangeSlider ? [] : acc.filter((d) => shouldPrepareSeriesDataLabels(d.series));

    if (labeled.length > 0) {
        const needSegments = labeled.some((d) => needsPlacementChecks(d.series));
        const needSimulation = labeled.some(
            (d) => needsPlacementChecks(d.series) && !d.series.dataLabels.allowOverlap,
        );

        const ownData = new Map(acc.map((d) => [d.series.id, d]));

        let segments: PlacementSegment[] = [];
        let obstacles: PlacementRect[] = [];
        let toPlace: Array<{points: PointData[]; series: PreparedLineSeries}> = labeled.map(
            (d) => ({points: d.points, series: d.series}),
        );

        if (needSegments || needSimulation) {
            const projectPoints = (s: PreparedLineSeries): PointData[] | null => {
                const seriesYAxis = yAxis[s.yAxis];
                const seriesYScale = yScale[s.yAxis];
                if (!seriesYScale) {
                    return null;
                }
                const yAxisTop = split.plots[seriesYAxis.plotIndex]?.top || 0;
                return projectLinePoints({
                    series: s,
                    xAxis,
                    xScale,
                    yAxis: seriesYAxis,
                    yScale: seriesYScale,
                    yAxisTop,
                });
            };

            const allLineSeries = (allSeries ?? series).filter(
                (s): s is PreparedLineSeries => s.type === 'line',
            );
            const seriesWithPoints: Array<{points: PointData[]; series: PreparedLineSeries}> = [];
            for (const s of allLineSeries) {
                const points = ownData.get(s.id)?.points ?? projectPoints(s);
                if (points) {
                    seriesWithPoints.push({points, series: s});
                }
            }

            if (needSegments) {
                segments = seriesWithPoints.flatMap(
                    (d) =>
                        ownData.get(d.series.id)?.getSegments() ??
                        buildSegmentGetter(
                            d.series,
                            d.points,
                            d.series.lineWidth,
                            getCurveFactory,
                        )(),
                );
            }

            if (needSimulation) {
                obstacles = getObstacleRectsFromLayers(
                    (otherLayers ?? []).filter((l) => !isLabeledLineLayer(l)),
                );
                toPlace = seriesWithPoints.filter((d) => shouldPrepareSeriesDataLabels(d.series));
            }
        }

        let measureLabel = allSeries && labelMeasurersByPass.get(allSeries);
        if (!measureLabel) {
            measureLabel = createLabelMeasurer({resolveFont: args.resolveFont});
            if (allSeries) {
                labelMeasurersByPass.set(allSeries, measureLabel);
            }
        }

        const pendingOwn = new Set(labeled.map((d) => d.series.id));
        for (const {points, series: s} of toPlace) {
            if (pendingOwn.size === 0) {
                break;
            }
            const seriesYScale = yScale[s.yAxis];
            if (!seriesYScale) {
                continue;
            }
            const yAxisTop = split.plots[yAxis[s.yAxis].plotIndex]?.top || 0;
            const yBottom = yAxisTop + Math.max(...(seriesYScale.range() as number[]));
            const labels = await placeLineDataLabels({
                measureLabel,
                bounds: {xMax, yBottom, yTop: yAxisTop},
                isOutsideBounds,
                obstacles,
                points,
                segments,
                series: s,
            });
            const own = ownData.get(s.id);
            if (own) {
                own.svgLabels = labels.svgLabels;
                own.htmlLabels = labels.htmlLabels;
                pendingOwn.delete(s.id);
            }
        }
    }

    return acc;
};
