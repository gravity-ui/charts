import React from 'react';

import type {AxisDomain, AxisScale} from 'd3-axis';
import type {Dispatch} from 'd3-dispatch';
import {select} from 'd3-selection';
import {line} from 'd3-shape';

import {getAxisPlotsPosition, getLineDashArray} from '~core/utils';

import type {ChartScale, PreparedSplit, PreparedXAxis, PreparedYAxis} from '../../hooks';
import type {TooltipDataChunk} from '../../types';
import type {useHoverResetKey} from '../useHoverResetKey';
import {getXValue, getYValue} from '../useShapes/utils';

import {useCrosshairHover} from './useCrosshairHover';

interface Props {
    resetKey: ReturnType<typeof useHoverResetKey>;
    xAxis: PreparedXAxis | null;
    yAxes: PreparedYAxis[];
    width: number;
    height: number;
    xScale?: ChartScale;
    yScale?: (ChartScale | undefined)[];
    split: PreparedSplit | undefined;
    plotElement: SVGGElement | null;
    dispatcher: Dispatch<object>;
    boundsOffsetLeft: number;
    boundsOffsetTop: number;
}

function isValidPosition(value: number | null): value is number {
    return Number.isFinite(value);
}

export const useCrosshair = (props: Props) => {
    const {
        xScale,
        plotElement,
        yScale,
        dispatcher,
        xAxis,
        yAxes,
        split,
        width,
        height: totalHeight,
        boundsOffsetTop,
        boundsOffsetLeft,
        resetKey,
    } = props;
    const crosshairEnabled =
        xAxis?.crosshair.enabled || yAxes.some((axis) => axis.crosshair.enabled);

    const {hovered, pointerPosition} = useCrosshairHover({
        dispatcher,
        enabled: crosshairEnabled,
        resetKey,
    });
    const pointerXPos = pointerPosition?.[0] ?? 0;
    const pointerYPos = pointerPosition?.[1] ?? 0;

    React.useEffect(() => {
        if (!plotElement) {
            return;
        }
        const plotCrosshairDataAttr = 'data-crosshair';

        const svgElement = select(plotElement);
        svgElement.selectAll(`[${plotCrosshairDataAttr}]`).remove();
        if (!xScale || !yScale?.length || !crosshairEnabled) {
            return;
        }

        const lineGenerator = line();

        if (xAxis?.crosshair.enabled && hovered?.length) {
            const crosshairDataAttr = 'data-crosshair-x-line';
            const getLineValue = (item: TooltipDataChunk) => {
                if (!xAxis.crosshair.snap) return pointerXPos - boundsOffsetLeft;
                const displayX = 'displayPosition' in item ? item.displayPosition?.[0] : undefined;
                if (displayX !== undefined) return displayX;
                const {data} = item;
                return data !== null && typeof data === 'object' && 'x' in data
                    ? getXValue({point: data, xAxis, xScale})
                    : null;
            };

            const crosshairSelection = svgElement
                .selectAll(`[${crosshairDataAttr}]`)
                .data(hovered.map(getLineValue).filter(isValidPosition))
                .join('g')
                .attr('pointer-events', 'none')
                .attr(plotCrosshairDataAttr, 1)
                .attr(crosshairDataAttr, 1);

            crosshairSelection
                .append('path')
                .attr('d', (lineValue) =>
                    lineGenerator([
                        [lineValue, 0],
                        [lineValue, totalHeight],
                    ]),
                )
                .attr('stroke', xAxis.crosshair.color)
                .attr('stroke-width', xAxis.crosshair.width)
                .attr(
                    'stroke-dasharray',
                    getLineDashArray(xAxis.crosshair.dashStyle, xAxis.crosshair.width),
                )
                .attr('opacity', xAxis.crosshair.opacity);

            // set layer placement
            crosshairSelection.each((_, i, nodes) => {
                const crossSelection = select(nodes[i]);

                if (xAxis.crosshair.layerPlacement === 'before') {
                    crossSelection.lower();
                } else {
                    crossSelection.raise();
                }
            });
        }

        yAxes.forEach((yAxis, index, currentArr) => {
            const yAxisScale = yScale[index] as AxisScale<AxisDomain> | undefined;

            if (
                !yAxisScale ||
                (index !== 0 && !yAxis.crosshair.snap && !currentArr[0].crosshair.snap)
            ) {
                return;
            }

            if (yAxis.crosshair.enabled && hovered?.length) {
                const crosshairDataAttr = `data-crosshair-y-line-${index}`;

                const crosshairPosition = getAxisPlotsPosition(yAxis, split);
                const getLineValue = (hoveredElement: TooltipDataChunk) => {
                    if (!yAxis.crosshair.snap) {
                        return pointerYPos - boundsOffsetTop;
                    }
                    const displayY =
                        'displayPosition' in hoveredElement
                            ? hoveredElement.displayPosition?.[1]
                            : undefined;
                    if (displayY !== undefined) {
                        return displayY - crosshairPosition[1];
                    }
                    const {data} = hoveredElement;
                    return data !== null && typeof data === 'object' && 'y' in data
                        ? getYValue({
                              point: data,
                              yAxis,
                              yScale: yAxisScale as ChartScale,
                          })
                        : null;
                };
                const crosshairSelection = svgElement
                    .selectAll(`[${crosshairDataAttr}]`)
                    .data(
                        hovered.flatMap((node) => {
                            const n = node as TooltipDataChunk & {series: {yAxis?: number}};
                            const yAxisIndex = n.series.yAxis ?? 0;
                            if (yAxis.crosshair.snap && !(yAxisIndex === index && node.closest)) {
                                return [];
                            }
                            const lineValue = getLineValue(node);
                            // For example, zero has no position on a logarithmic axis.
                            return isValidPosition(lineValue) ? [lineValue] : [];
                        }),
                    )
                    .join('g')
                    .attr('pointer-events', 'none')
                    .attr(plotCrosshairDataAttr, 1)
                    .attr(crosshairDataAttr, 1)
                    .style(
                        'transform',
                        yAxis.crosshair.snap
                            ? `translate(${crosshairPosition[0]}px, ${crosshairPosition[1]}px)`
                            : 'translate(0, 0)',
                    );

                crosshairSelection
                    .append('path')
                    .attr('d', (lineValue) => {
                        const points: [number, number][] = [
                            [0, lineValue],
                            [width, lineValue],
                        ];

                        return lineGenerator(points);
                    })
                    .attr('stroke', yAxis.crosshair.color)
                    .attr('stroke-width', yAxis.crosshair.width)
                    .attr(
                        'stroke-dasharray',
                        getLineDashArray(yAxis.crosshair.dashStyle, yAxis.crosshair.width),
                    )
                    .attr('opacity', yAxis.crosshair.opacity);

                crosshairSelection.each((_, i, nodes) => {
                    const plotLineSelection = select(nodes[i]);

                    if (yAxis.crosshair.layerPlacement === 'before') {
                        plotLineSelection.lower();
                    } else {
                        plotLineSelection.raise();
                    }
                });
            }
        });
    }, [
        plotElement,
        hovered,
        crosshairEnabled,
        xAxis,
        yAxes,
        xScale,
        totalHeight,
        pointerXPos,
        boundsOffsetLeft,
        yScale,
        split,
        width,
        pointerYPos,
        boundsOffsetTop,
    ]);
};
