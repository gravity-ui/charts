import React from 'react';

import type {Dispatch} from 'd3-dispatch';

import type {ChartScale} from '~core/scales/types';
import type {ShapesBySeriesType} from '~core/shapes/types';
import {EventType} from '~core/utils';
import {getClosestPoints} from '~core/utils/get-closest-data';
import {getHoveredPlots} from '~core/utils/get-hovered-plots';
import {calculateNumericProperty} from '~core/utils/math';
import {getSvgScreenPoint} from '~core/utils/svg-screen-point';

import type {PreparedXAxis, PreparedYAxis} from '../../hooks';
import type {ChartFormats, ChartTooltip, ChartTooltipRendererArgs, ChartYAxis} from '../../types';
import {SeriesRegistryContext} from '../SeriesRegistryContext';

type Props = {
    boundsHeight: number;
    boundsOffsetLeft: number;
    boundsOffsetTop: number;
    boundsWidth: number;
    defaultState?: {hoveredPosition?: {x: number | string; y: number | string}};
    dispatcher: Dispatch<object>;
    layerIndexes: Map<string, number>;
    shapesBySeriesType: ShapesBySeriesType;
    shapesReady: boolean;
    svgRef: React.RefObject<SVGSVGElement | null>;
    xAxis: PreparedXAxis | null;
    yAxis: PreparedYAxis[];
    xScale?: ChartScale;
    yScale?: (ChartScale | undefined)[];
    formats?: ChartFormats;
    valueFormat?: ChartTooltip['valueFormat'];
};

export function useDefaultState(props: Props) {
    const registry = React.useContext(SeriesRegistryContext);
    const {
        boundsHeight,
        boundsOffsetLeft,
        boundsOffsetTop,
        boundsWidth,
        defaultState,
        dispatcher,
        layerIndexes,
        shapesBySeriesType,
        shapesReady,
        svgRef,
        xAxis,
        yAxis,
        xScale,
        yScale,
        formats,
        valueFormat,
    } = props;

    const appliedRef = React.useRef(false);

    React.useEffect(() => {
        const hoveredPosition = defaultState?.hoveredPosition;

        if (appliedRef.current || !shapesReady || !hoveredPosition) {
            return;
        }

        appliedRef.current = true;

        // Defer dispatch so shape components (Area, Line, etc.) register their hover-shape.*
        // listeners first; parent effects run before child effects in React.
        queueMicrotask(() => {
            const x = calculateNumericProperty({value: hoveredPosition.x, base: boundsWidth});
            const y = calculateNumericProperty({value: hoveredPosition.y, base: boundsHeight});

            if (x === undefined || y === undefined) {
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
            const svgPointerX = x + boundsOffsetLeft;
            const svgPointerY = y + boundsOffsetTop;

            dispatcher.call(
                EventType.HOVER_SHAPE,
                undefined,
                closest,
                [svgPointerX, svgPointerY],
                hoveredPlotsArg,
            );

            const svg = svgRef.current;
            const screenPoint = getSvgScreenPoint(svg, svgPointerX, svgPointerY);
            const syntheticEvent =
                svg &&
                new PointerEvent('pointermove', {
                    bubbles: true,
                    clientX: screenPoint.x,
                    clientY: screenPoint.y,
                });

            if (syntheticEvent) {
                svgRef.current?.dispatchEvent(syntheticEvent);
            }

            dispatcher.call(
                EventType.POINTERMOVE_CHART,
                {},
                {
                    hovered: closest,
                    xAxis,
                    yAxis: yAxis[0] as ChartYAxis,
                    hoveredPlotBands: plotBands,
                    hoveredPlotLines: plotLines,
                    hoveredPlotShapes: plotShapes,
                    formats,
                    ...(valueFormat === undefined ? {} : {valueFormat}),
                } satisfies ChartTooltipRendererArgs,
                syntheticEvent,
            );
        });
    }, [
        boundsHeight,
        boundsOffsetLeft,
        boundsOffsetTop,
        boundsWidth,
        defaultState,
        dispatcher,
        formats,
        registry,
        layerIndexes,
        shapesBySeriesType,
        shapesReady,
        svgRef,
        valueFormat,
        xAxis,
        xScale,
        yAxis,
        yScale,
    ]);
}
