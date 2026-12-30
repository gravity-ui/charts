import React from 'react';

import type {Dispatch} from 'd3-dispatch';
import isEqual from 'es-toolkit/compat/isEqual';

import {getPreparedRangeSlider} from '~core/axes/range-slider';
import {DEFAULT_AXIS_TYPE, DEFAULT_PALETTE} from '~core/constants';
import {getHorizontalAxisOffsets} from '~core/layout/chart-dimensions';
import {getPreparedSeries} from '~core/series';
import type {AxisTickRequest} from '~core/series/axis-contract';
import {finalizePreparedLegend, getPreparedLegend} from '~core/series/prepare-legend';
import {getPreparedOptions} from '~core/series/prepare-options';
import type {SeriesRegistry} from '~core/series/seriesRegistry';
import {getActiveLegendItems, getAllLegendItems} from '~core/series/utils';
import type {ShapesBySeriesType} from '~core/shapes/types';
import {createIsOutsideBounds} from '~core/shapes/utils';
import {
    getEffectiveXRange,
    getOnlyVisibleSeries,
    getSortedSeriesData,
    getZoomedSeriesData,
    isBandScale,
} from '~core/utils';
import {getAxisTickRequest} from '~core/utils/axis/tick-request';
import {isDataEqual} from '~core/utils/equal';
import {createFontResolver} from '~core/utils/font';
import {hasGradient} from '~core/utils/gradient';

import {getShapes, getVisibleSeries, useZoom} from '../../hooks';
import type {
    ChartScale,
    LegendItem,
    OnLegendItemClick,
    PreparedLegend,
    PreparedRangeSlider,
    PreparedSeries,
    PreparedSeriesOptions,
    PreparedSplit,
    PreparedXAxis,
    PreparedYAxis,
    RangeSliderState,
    ZoomState,
} from '../../hooks';
import type {PreparedChart, PreparedTitle} from '../../hooks/types';
import type {GradientLayoutReference} from '../../hooks/useShapes/types';
import type {ChartAxisType, LegendConfig} from '../../types';
import {SeriesRegistryContext} from '../SeriesRegistryContext';
import {getInitialRangeSliderState} from '../utils';

import type {GradientReferenceCacheEntry} from './gradientReferenceCache';
import {isGradientReferenceCurrent} from './gradientReferenceCache';
import {prepareAxisLayout} from './prepareAxisLayout';
import {prepareGradientReference} from './prepareGradientReference';
import {reconcileLegendSelection} from './reconcileLegendSelection';
import type {ChartInnerProps, ChartPreparation} from './types';
import {getNormalizedXAxis, getNormalizedYAxis, getPreparedChart, getPreparedTitle} from './utils';
import {hasAtLeastOneSeriesDataPerPlot} from './utils/common';

interface Props extends Omit<ChartInnerProps, 'chartApi'> {
    clipPathId: string;
    dispatcher: Dispatch<object>;
    htmlLayout: HTMLElement | null;
    plotNode: SVGGElement | null;
    updateRangeSliderState: (nextState?: RangeSliderState) => void;
    updateZoomState: (nextZoomState: Partial<ZoomState>) => void;
    zoomState: Partial<ZoomState>;
    rangeSliderState?: RangeSliderState;
}

function getBoundsOffsetTop({
    chartMarginTop,
    preparedLegend,
    legendConfig,
}: {
    chartMarginTop: number;
    preparedLegend: PreparedLegend | null;
    legendConfig: LegendConfig | undefined;
}): number {
    return (
        chartMarginTop +
        (preparedLegend?.enabled && preparedLegend.position === 'top'
            ? (legendConfig?.height ?? 0) + preparedLegend.margin
            : 0)
    );
}

const EMPTY_SHAPES_BY_SERIES_TYPE: ShapesBySeriesType = new Map();
const EMPTY_LAYER_INDEXES = new Map<string, number>();

interface RangeSliderConfig {
    axisType: ChartAxisType;
    defaultRange: PreparedRangeSlider['defaultRange'];
    enabled: boolean;
}

/**
 * Whether the range slider state of the previous data no longer applies. Zoom also copies its x
 * range into the state, so the state of a chart without a slider is kept while it stays disabled.
 */
function isRangeSliderChanged(previous: RangeSliderConfig | undefined, next: RangeSliderConfig) {
    return (
        !previous ||
        previous.axisType !== next.axisType ||
        previous.enabled !== next.enabled ||
        (next.enabled && previous.defaultRange !== next.defaultRange)
    );
}

interface ChartState {
    tickRequests: {x: AxisTickRequest; y: AxisTickRequest[]};
    preparation: ChartPreparation & {registry: SeriesRegistry};
    gradientReference?: GradientLayoutReference;
    allPreparedSeries: PreparedSeries[];
    boundsHeight: number;
    boundsOffsetLeft: number;
    boundsOffsetTop: number;
    boundsWidth: number;
    layerIndexes: Map<string, number>;
    legendConfig: LegendConfig;
    legendItems: LegendItem[][];
    preparedLegend: PreparedLegend;
    preparedSeries: PreparedSeries[];
    preparedSeriesOptions: PreparedSeriesOptions;
    preparedSplit: PreparedSplit;
    rendering?: Promise<void>;
    shapes: React.ReactElement[];
    shapesBySeriesType: ShapesBySeriesType;
    xAxis: PreparedXAxis | null;
    xScale: ChartScale | undefined;
    yAxis: PreparedYAxis[];
    yScale: (ChartScale | undefined)[] | undefined;
    activeLegendItems: string[];
    preparedChart: PreparedChart | undefined;
    preparedTitle: PreparedTitle | undefined;
}

export function useChartInnerProps(props: Props) {
    const {
        clipPathId,
        data,
        dispatcher,
        height,
        htmlLayout,
        plotNode,
        rangeSliderState,
        width,
        updateRangeSliderState,
        updateZoomState,
        zoomState,
        reflowId,
        onRenderError,
    } = props;

    const svgRef = React.useRef<SVGSVGElement | null>(null);
    const selectedLegendItemsRef = React.useRef<string[] | null>(null);
    const [legendSelectionVersion, updateLegendSelectionVersion] = React.useReducer(
        (version: number) => version + 1,
        0,
    );
    const registry = React.useContext(SeriesRegistryContext);
    const [state, setState] = React.useState<ChartState | null>(null);
    // Geometry from a previous descriptor cannot be interpreted by the new plugin.
    const chartState = state?.preparation.registry === registry ? state : null;
    const prevStateValue = React.useRef(state);
    const previousRangeSliderRef = React.useRef<RangeSliderConfig>();
    const currentRunRef = React.useRef(0);
    const gradientReferenceRef = React.useRef<GradientReferenceCacheEntry>();
    const preparedRangeSlider = React.useMemo(
        () => getPreparedRangeSlider({xAxis: data.xAxis}),
        [data.xAxis],
    );
    const preparation = React.useMemo(
        () => ({
            height,
            width,
            data,
            registry,
            legendSelectionVersion,
            zoomState,
            rangeSliderState,
            preparedRangeSlider,
            dispatcher,
            htmlLayout,
            updateRangeSliderState,
            updateZoomState,
            clipPathId,
            reflowId,
        }),
        [
            height,
            width,
            data,
            registry,
            legendSelectionVersion,
            zoomState,
            rangeSliderState,
            preparedRangeSlider,
            dispatcher,
            htmlLayout,
            updateRangeSliderState,
            updateZoomState,
            clipPathId,
            reflowId,
        ],
    );
    const currentPreparation = React.useRef(preparation);
    currentPreparation.current = preparation;
    const failedPreparation = React.useRef<object>();
    const onRenderErrorRef = React.useRef(onRenderError);
    onRenderErrorRef.current = onRenderError;
    const reportPreparationError = React.useCallback(
        (error: unknown, generation: ChartPreparation) => {
            if (generation !== currentPreparation.current) return;
            failedPreparation.current = generation;
            if (onRenderErrorRef.current) {
                onRenderErrorRef.current(error, generation);
            } else {
                throw error;
            }
        },
        [],
    );
    const handlePreparationError = React.useCallback(
        (error: unknown) => {
            if (chartState) reportPreparationError(error, chartState.preparation);
        },
        [chartState, reportPreparationError],
    );
    React.useEffect(() => {
        const {
            height,
            width,
            data,
            zoomState,
            rangeSliderState,
            preparedRangeSlider,
            dispatcher,
            htmlLayout,
            updateRangeSliderState,
            updateZoomState,
            clipPathId,
        } = preparation;
        currentRunRef.current++;
        const currentRun = currentRunRef.current;
        const controller = new AbortController();
        const selectedLegendItems = selectedLegendItemsRef.current;
        const rangeSlider: RangeSliderConfig = {
            axisType: data.xAxis?.type ?? DEFAULT_AXIS_TYPE,
            defaultRange: preparedRangeSlider.defaultRange,
            enabled: preparedRangeSlider.enabled,
        };
        const previousRangeSlider = previousRangeSliderRef.current;
        previousRangeSliderRef.current = rangeSlider;

        if (
            rangeSliderState !== undefined &&
            isRangeSliderChanged(previousRangeSlider, rangeSlider)
        ) {
            updateRangeSliderState(undefined);
            return;
        }

        (async function () {
            const previous = prevStateValue.current?.preparation;
            const chartDataChanged =
                previous?.registry !== registry || !isDataEqual(previous.data, data);

            const resolveFont = createFontResolver({svg: svgRef.current});
            const preparedTitle = await getPreparedTitle({
                title: data.title,
                chartWidth: width,
                chartHeight: height,
                chartMargin: data.chart?.margin,
            });
            if (currentRunRef.current !== currentRun) {
                return;
            }
            const preparedChart = getPreparedChart({
                registry,
                chart: data.chart,
                formats: data.formats,
                seriesData: data.series.data,
                preparedTitle,
            });

            const zoomType = preparedChart.zoom?.type;
            if (
                (zoomState.x && !zoomType?.includes('x')) ||
                (zoomState.y && !zoomType?.includes('y'))
            ) {
                updateZoomState({});
                return;
            }

            const colors = data.colors ?? DEFAULT_PALETTE;
            const normalizedSeriesData = getSortedSeriesData({
                registry,
                seriesData: data.series.data,
                xAxis: data.xAxis,
                yAxis: data.yAxis,
            });
            const normalizedXAxis = getNormalizedXAxis({xAxis: data.xAxis});
            const normalizedYAxis = getNormalizedYAxis({yAxis: data.yAxis});
            const preparedSeriesOptions = getPreparedOptions(data.series.options, registry);
            const legendOptions = await getPreparedLegend({
                registry,
                legend: data.legend,
                series: normalizedSeriesData,
                chartWidth: width,
                chartMargin: preparedChart.margin,
            });

            let allPreparedSeries: PreparedSeries[];
            if (chartDataChanged) {
                allPreparedSeries = await getPreparedSeries({
                    registry,
                    seriesData: normalizedSeriesData,
                    seriesOptions: data.series.options,
                    preparedLegend: legendOptions,
                    colors,
                    xAxis: normalizedXAxis,
                    yAxis: normalizedYAxis,
                    chartNumberFormat: preparedChart.formats.number,
                });
            } else {
                allPreparedSeries = prevStateValue.current?.allPreparedSeries ?? [];
            }

            const nextSelectedLegendItems =
                chartDataChanged && selectedLegendItems !== null
                    ? reconcileLegendSelection(
                          selectedLegendItems,
                          prevStateValue.current?.allPreparedSeries ?? [],
                          allPreparedSeries,
                      )
                    : selectedLegendItems;
            const enabledLegendItems = new Set(getAllLegendItems(allPreparedSeries));
            const nextActiveLegendItems =
                nextSelectedLegendItems?.filter((id) => enabledLegendItems.has(id)) ??
                getActiveLegendItems(allPreparedSeries);
            const previousActiveLegendItems = prevStateValue.current?.activeLegendItems;
            const activeLegendItems =
                previousActiveLegendItems &&
                isEqual(previousActiveLegendItems, nextActiveLegendItems)
                    ? previousActiveLegendItems
                    : nextActiveLegendItems;
            const visiblePreparedSeries = getVisibleSeries({
                preparedSeries: allPreparedSeries,
                activeLegendItems,
            });

            const effectiveZoomState: Partial<ZoomState> = {};
            const effectiveX = getEffectiveXRange(zoomState.x, rangeSliderState);

            if (effectiveX !== undefined) {
                effectiveZoomState.x = effectiveX;
            }

            if (zoomState.y !== undefined) {
                effectiveZoomState.y = zoomState.y;
            }

            const {preparedSeries, preparedShapesSeries} = getZoomedSeriesData({
                registry,
                seriesData: visiblePreparedSeries,
                xAxis: normalizedXAxis,
                yAxis: normalizedYAxis,
                zoomState: effectiveZoomState,
            });

            const {preparedLegend, legendConfig, legendItems} = await finalizePreparedLegend({
                chartWidth: width,
                chartHeight: height,
                chartMargin: preparedChart.margin,
                series: preparedSeries,
                preparedLegend: legendOptions,
            });

            const {
                xAxis,
                yAxis,
                split: preparedSplit,
                axisData,
                xScale,
                yScale,
                boundsWidth,
                boundsHeight,
            } = await prepareAxisLayout({
                registry,
                resolveFont,
                height,
                preparedChart,
                legendConfig,
                preparedLegend,
                preparedSeries,
                viewport: {series: preparedShapesSeries, zoomState: effectiveZoomState},
                preparedSeriesOptions,
                width,
                xAxis: normalizedXAxis,
                yAxis: normalizedYAxis,
                split: data.split,
                rangeSliderState,
                zoomState,
            });

            // Only a preset needs a stored window. The full view fits the main plot independently.
            if (
                rangeSlider.enabled &&
                rangeSlider.defaultRange?.size !== undefined &&
                rangeSliderState === undefined &&
                xScale &&
                !isBandScale(xScale)
            ) {
                if (currentRunRef.current !== currentRun) {
                    return;
                }

                updateRangeSliderState(
                    getInitialRangeSliderState({
                        defaultRange: rangeSlider.defaultRange,
                        xScale,
                    }),
                );
                return;
            }

            let gradientReference = gradientReferenceRef.current;
            const getGradientReference = async (): Promise<GradientLayoutReference> => {
                if (
                    !gradientReference ||
                    !isGradientReferenceCurrent(gradientReference, {
                        width,
                        height,
                        allPreparedSeries,
                        activeLegendItems,
                    })
                ) {
                    const reference = Object.keys(effectiveZoomState).length
                        ? await prepareGradientReference({
                              registry,
                              resolveFont,
                              height,
                              width,
                              preparedChart,
                              legendConfig,
                              preparedLegend,
                              preparedSeries: visiblePreparedSeries,
                              preparedSeriesOptions,
                              xAxis: normalizedXAxis,
                              yAxis: normalizedYAxis,
                              split: data.split,
                          })
                        : {
                              boundsWidth,
                              boundsHeight,
                              series: visiblePreparedSeries,
                              xAxis,
                              yAxis,
                              split: preparedSplit,
                              xScale,
                              yScale,
                          };
                    gradientReference = {
                        width,
                        height,
                        allPreparedSeries,
                        activeLegendItems,
                        data: reference,
                    };
                }
                return gradientReference.data;
            };

            const {shapes, shapesBySeriesType, layerIndexes, rendering} = await getShapes({
                registry,
                resolveFont,
                signal: controller.signal,
                boundsWidth,
                boundsHeight,
                dispatcher,
                series: preparedShapesSeries,
                seriesOptions: preparedSeriesOptions,
                xAxis,
                xScale,
                yAxis,
                yScale,
                split: preparedSplit,
                htmlLayout,
                clipPathId,
                isOutsideBounds: createIsOutsideBounds({boundsWidth, boundsHeight}),
                zoomState: effectiveZoomState,
                getGradientReference,
                chartNumberFormat: preparedChart.formats.number,
            });

            const boundsOffsetTop = getBoundsOffsetTop({
                chartMarginTop: preparedChart.margin.top,
                preparedLegend,
                legendConfig,
            });

            // We need to calculate the width of each left axis because the first axis can be hidden
            const boundsOffsetLeft =
                preparedChart.margin.left +
                getHorizontalAxisOffsets({preparedYAxis: yAxis, preparedLegend, legendConfig}).left;

            const hasVisibleGradient =
                getOnlyVisibleSeries(visiblePreparedSeries).some(hasGradient);
            const activeGradientReference = hasVisibleGradient
                ? await getGradientReference()
                : undefined;
            const newStateValue = {
                tickRequests: {
                    x:
                        xAxis && xScale && !xAxis.ticks.values
                            ? getAxisTickRequest('x', xAxis, xScale, axisData.x)
                            : {},
                    y: yAxis.map((axis, index) => {
                        const scale = yScale?.[index];
                        return scale && !axis.ticks.values
                            ? getAxisTickRequest('y', axis, scale, axisData.y[index])
                            : {};
                    }),
                },
                preparation,
                gradientReference: activeGradientReference,
                allPreparedSeries,
                boundsHeight,
                boundsOffsetLeft,
                boundsOffsetTop,
                boundsWidth,
                layerIndexes,
                legendConfig,
                legendItems,
                preparedLegend,
                preparedSeries,
                preparedSeriesOptions,
                preparedSplit,
                shapes,
                rendering,
                shapesBySeriesType,
                xAxis,
                xScale,
                yAxis,
                yScale,
                activeLegendItems,
                preparedChart,
                preparedTitle,
            };

            if (currentRunRef.current === currentRun) {
                selectedLegendItemsRef.current = nextSelectedLegendItems;
                gradientReferenceRef.current = hasVisibleGradient ? gradientReference : undefined;
                if (
                    prevStateValue.current?.preparation !== preparation ||
                    !isEqual(prevStateValue.current, newStateValue)
                ) {
                    setState(newStateValue);
                    prevStateValue.current = newStateValue;
                }
            }
        })().catch((error: unknown) => {
            if (currentRunRef.current === currentRun) {
                reportPreparationError(error, preparation);
            }
        });
        return () => {
            controller.abort();
            currentRunRef.current++;
        };
    }, [preparation, registry, reportPreparationError]);

    // additional start

    const preparedSeries = React.useMemo(
        () => chartState?.preparedSeries ?? [],
        [chartState?.preparedSeries],
    );
    const activeLegendItems = React.useMemo(
        () => chartState?.activeLegendItems ?? [],
        [chartState?.activeLegendItems],
    );
    const boundsHeight = chartState?.boundsHeight ?? 0;
    const boundsWidth = chartState?.boundsWidth ?? 0;

    const xAxis = chartState?.xAxis ?? null;
    const yAxis = React.useMemo(() => chartState?.yAxis ?? [], [chartState?.yAxis]);

    const handleLegendItemClick: OnLegendItemClick = React.useCallback(
        ({id, metaKey}) => {
            const allItems = getAllLegendItems(preparedSeries);
            const onlyItemSelected =
                selectedLegendItemsRef.current !== null &&
                activeLegendItems.length === 1 &&
                activeLegendItems.includes(id);
            let nextActiveLegendItems: string[];

            if (metaKey && activeLegendItems.includes(id)) {
                nextActiveLegendItems = activeLegendItems.filter((item) => item !== id);
            } else if (metaKey && !activeLegendItems.includes(id)) {
                nextActiveLegendItems = activeLegendItems.concat(id);
            } else if (onlyItemSelected && allItems.length === 1) {
                nextActiveLegendItems = [];
            } else if (onlyItemSelected) {
                nextActiveLegendItems = allItems;
            } else {
                nextActiveLegendItems = [id];
            }

            currentRunRef.current++;
            // Keep disabled items' selection while clicks affect only the displayed legend.
            const selected = selectedLegendItemsRef.current;
            const disabledSelectedItems = preparedSeries
                .filter(
                    (series) =>
                        !series.legend.enabled &&
                        !allItems.includes(series.legend.groupId) &&
                        (selected ? selected.includes(series.legend.groupId) : series.visible),
                )
                .map((series) => series.legend.groupId);
            selectedLegendItemsRef.current = [
                ...new Set([...nextActiveLegendItems, ...disabledSelectedItems]),
            ];
            updateLegendSelectionVersion();
        },
        [preparedSeries, activeLegendItems],
    );

    const handleAttemptToSetZoomState = React.useCallback(
        (nextZoomState: Partial<ZoomState>) => {
            const {preparedShapesSeries: nextZoomedSeriesData} = getZoomedSeriesData({
                registry,
                seriesData: getVisibleSeries({
                    preparedSeries: chartState?.allPreparedSeries ?? [],
                    activeLegendItems,
                }).filter((series) => series.visible),
                xAxis,
                yAxis,
                zoomState: nextZoomState,
            });

            const hasData = hasAtLeastOneSeriesDataPerPlot(nextZoomedSeriesData, yAxis, registry);

            if (hasData) {
                updateZoomState(nextZoomState);
            }
        },
        [registry, chartState?.allPreparedSeries, activeLegendItems, updateZoomState, xAxis, yAxis],
    );

    useZoom({
        node: plotNode,
        onUpdate: handleAttemptToSetZoomState,
        plotContainerHeight: boundsHeight,
        plotContainerWidth: boundsWidth,
        preparedSplit: chartState?.preparedSplit,
        preparedZoom: chartState?.preparedChart?.zoom ?? null,
        xAxis,
        xScale: chartState?.xScale,
        yAxis,
        yScale: chartState?.yScale,
    });

    // additional end

    return {
        ...chartState,
        svgRef,
        activeLegendItems,
        preparedSeries,
        boundsOffsetLeft: chartState?.boundsOffsetLeft ?? 0,
        boundsOffsetTop: chartState?.boundsOffsetTop ?? 0,
        boundsHeight,
        boundsWidth,
        xAxis,
        yAxis,
        shapesBySeriesType: chartState?.shapesBySeriesType ?? EMPTY_SHAPES_BY_SERIES_TYPE,
        layerIndexes: chartState?.layerIndexes ?? EMPTY_LAYER_INDEXES,
        hasFailed: () => failedPreparation.current === preparation,
        shapesReady: Boolean(chartState),
        shapesCurrent: chartState?.preparation === preparation,
        handlePreparationError,
        handleLegendItemClick,
        preparedTitle: chartState?.preparedTitle,
        preparedChart: chartState?.preparedChart,
    };
}
