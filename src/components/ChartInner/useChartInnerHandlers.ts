import React from 'react';

import type {Dispatch} from 'd3-dispatch';
import {pointer} from 'd3-selection';

import type {ChartScale} from '~core/scales/types';
import type {ShapesBySeriesType} from '~core/shapes/types';
import type {ChartApi, ChartLegacyClickData} from '~core/types';
import {EventType} from '~core/utils';
import {getChartTargets} from '~core/utils/chart-interaction';
import {getClosestPoints} from '~core/utils/get-closest-data';
import {getHoveredPlots} from '~core/utils/get-hovered-plots';
import {throttle} from '~core/utils/throttle';

import type {PreparedXAxis, PreparedYAxis} from '../../hooks';
import type {useHoverResetKey} from '../../hooks/useHoverResetKey';
import type {
    ChartFormats,
    ChartTooltip,
    ChartTooltipRendererArgs,
    ChartYAxis,
    PointPosition,
} from '../../types';
import {SeriesRegistryContext} from '../SeriesRegistryContext';

import type {useChartInnerState} from './useChartInnerState';

type ChartInnerState = ReturnType<typeof useChartInnerState>;

interface Props {
    chartApi: ChartApi;
    clickMode: 'plot' | 'tooltip';
    resetKey: ReturnType<typeof useHoverResetKey>;
    boundsHeight: number;
    boundsOffsetLeft: number;
    boundsOffsetTop: number;
    boundsWidth: number;
    dispatcher: Dispatch<object>;
    layerIndexes: Map<string, number>;
    shapesBySeriesType: ShapesBySeriesType;
    svgContainer: SVGSVGElement | null;
    togglePinTooltip: ChartInnerState['togglePinTooltip'];
    tooltipPinned: boolean;
    unpinTooltip: ChartInnerState['unpinTooltip'];
    xAxis: PreparedXAxis | null;
    yAxis: PreparedYAxis[];
    xScale?: ChartScale;
    yScale?: (ChartScale | undefined)[];
    tooltipThrottle: number;
    formats?: ChartFormats;
    valueFormat?: ChartTooltip['valueFormat'];
}

export function useChartInnerHandlers(props: Props) {
    const registry = React.useContext(SeriesRegistryContext);
    const {
        chartApi,
        clickMode,
        boundsHeight,
        boundsOffsetLeft,
        boundsOffsetTop,
        boundsWidth,
        dispatcher,
        layerIndexes,
        shapesBySeriesType,
        svgContainer,
        togglePinTooltip,
        tooltipPinned,
        unpinTooltip,
        xAxis,
        yAxis,
        xScale,
        yScale,
        tooltipThrottle,
        resetKey,
        formats,
        valueFormat,
    } = props;

    // Strict on purpose, unlike `createIsOutsideBounds`: these are pointer
    // coordinates, so there is no scale rounding to compensate for.
    const isOutsideBounds = React.useCallback(
        (x: number, y: number) => {
            return x < 0 || x > boundsWidth || y < 0 || y > boundsHeight;
        },
        [boundsHeight, boundsWidth],
    );

    const handleMove = React.useCallback(
        ([pointerX, pointerY]: PointPosition, event: React.MouseEvent | React.TouchEvent) => {
            if (tooltipPinned) {
                return;
            }

            const x = pointerX - boundsOffsetLeft;
            const y = pointerY - boundsOffsetTop;
            if (isOutsideBounds(x, y)) {
                dispatcher.call(EventType.HOVER_SHAPE, {}, undefined);
                dispatcher.call(EventType.POINTERMOVE_CHART, {}, undefined, event);
                return;
            }

            const closest = getClosestPoints({
                registry,
                position: [x, y],
                xAxis,
                layerIndexes,
                shapesBySeriesType,
                boundsHeight,
                boundsWidth,
            });
            const {plotBands, plotLines, plotShapes} = getHoveredPlots({
                pointerX: x,
                pointerY: y,
                xAxis,
                yAxis,
                xScale,
                yScale,
            });
            const hoveredPlotsArg = {bands: plotBands, lines: plotLines, shapes: plotShapes};
            dispatcher.call(
                EventType.HOVER_SHAPE,
                event.target,
                closest,
                [pointerX, pointerY],
                hoveredPlotsArg,
            );
            dispatcher.call(
                EventType.POINTERMOVE_CHART,
                {},
                {
                    hovered: closest,
                    xAxis,
                    yAxis: yAxis[0] as ChartYAxis,
                    hoveredPlotLines: plotLines,
                    hoveredPlotBands: plotBands,
                    formats,
                    ...(valueFormat === undefined ? {} : {valueFormat}),
                } satisfies ChartTooltipRendererArgs,
                event,
            );
        },
        [
            tooltipPinned,
            boundsOffsetLeft,
            boundsOffsetTop,
            isOutsideBounds,
            dispatcher,
            registry,
            layerIndexes,
            shapesBySeriesType,
            boundsHeight,
            boundsWidth,
            xAxis,
            yAxis,
            xScale,
            yScale,
            formats,
            valueFormat,
        ],
    );

    const handlePointerMove: React.PointerEventHandler<SVGSVGElement> = React.useCallback(
        (event) => {
            if (event.pointerType === 'touch') {
                return;
            }

            const [pointerX, pointerY] = pointer(event, svgContainer);
            handleMove([pointerX, pointerY], event);
        },
        [svgContainer, handleMove],
    );

    const throttledHandlePointerMove = React.useMemo(
        () => throttle(handlePointerMove, tooltipThrottle),
        [handlePointerMove, tooltipThrottle],
    );

    const handlePointerLeave: React.PointerEventHandler<SVGSVGElement> = (event) => {
        if (tooltipPinned) {
            return;
        }

        throttledHandlePointerMove.cancel();
        dispatcher.call(EventType.HOVER_SHAPE, {}, undefined);
        dispatcher.call(EventType.POINTERMOVE_CHART, {}, undefined, event);
    };

    const handleTouchMove: React.TouchEventHandler<SVGSVGElement> = React.useCallback(
        (event) => {
            const touch = event.touches[0];
            const [pointerX, pointerY] = pointer(touch, svgContainer);
            handleMove([pointerX, pointerY], event);
        },
        [svgContainer, handleMove],
    );

    const throttledHandleTouchMove = React.useMemo(
        () => throttle(handleTouchMove, tooltipThrottle),
        [handleTouchMove, tooltipThrottle],
    );

    React.useEffect(() => {
        return () => {
            throttledHandlePointerMove.cancel();
            throttledHandleTouchMove.cancel();
        };
    }, [resetKey, throttledHandlePointerMove, throttledHandleTouchMove]);

    const handleChartClick = (event: React.MouseEvent<SVGSVGElement>) => {
        const [pointerX, pointerY] = pointer(event, svgContainer);
        const x = pointerX - boundsOffsetLeft;
        const y = pointerY - boundsOffsetTop;

        if (boundsWidth <= 0 || boundsHeight <= 0 || isOutsideBounds(x, y)) {
            return;
        }

        const items = getClosestPoints({
            registry,
            position: [x, y],
            xAxis,
            layerIndexes,
            shapesBySeriesType,
            boundsHeight,
            boundsWidth,
        });
        const selected = items.find((item) => item.closest);
        if (dispatcher.on(EventType.CLICK_CHART) && (clickMode === 'plot' || selected)) {
            const screenPosition: PointPosition = [event.clientX, event.clientY];
            let targets: Required<ChartLegacyClickData>['targets'] | undefined;
            const payload: Required<ChartLegacyClickData> = {
                position: [x, y],
                get targets() {
                    targets ??= svgContainer ? getChartTargets(svgContainer, screenPosition) : [];
                    return targets;
                },
                chart: chartApi,
                event: event.nativeEvent,
                point: selected?.data,
                series: selected?.series,
            };
            dispatcher.call(EventType.CLICK_CHART, undefined, payload, event);
        }

        if (!selected) {
            if (tooltipPinned) unpinTooltip?.();
            return;
        }

        const nextTooltipFixed = !tooltipPinned;

        if (!nextTooltipFixed) {
            const {plotBands, plotLines, plotShapes} = getHoveredPlots({
                pointerX: x,
                pointerY: y,
                xAxis,
                yAxis,
                xScale,
                yScale,
            });
            const hoveredPlotsArg = {bands: plotBands, lines: plotLines, shapes: plotShapes};
            dispatcher.call(
                EventType.HOVER_SHAPE,
                event.target,
                items,
                [pointerX, pointerY],
                hoveredPlotsArg,
            );
            dispatcher.call(
                EventType.POINTERMOVE_CHART,
                {},
                {
                    hovered: items,
                    xAxis,
                    yAxis: yAxis[0] as ChartYAxis,
                    hoveredPlotBands: plotBands,
                    hoveredPlotLines: plotLines,
                    hoveredPlotShapes: plotShapes,
                    formats,
                    ...(valueFormat === undefined ? {} : {valueFormat}),
                } satisfies ChartTooltipRendererArgs,
                event,
            );
        }

        togglePinTooltip?.(nextTooltipFixed, event);
    };

    return {
        handleChartClick,
        handlePointerLeave,
        throttledHandlePointerMove,
        throttledHandleTouchMove,
    };
}
