import {color} from 'd3-color';
import type {Dispatch} from 'd3-dispatch';
import {select} from 'd3-selection';

import type {RenderLayerElements} from '~core/series/plugin';
import {renderDataLabels} from '~core/shapes/data-labels';
import {createSvgHoverUpdater, getInactiveOpacity} from '~core/shapes/hover-opacity';
import type {HoverState} from '~core/shapes/hover-state';
import {resolveSeriesHoverState} from '~core/shapes/hover-state';

import {block} from '../../utils';

import type {BarYPluginOptions, BarYShapesArgs, PreparedBarYData} from './types';
import {getAdjustedRectBorderPath, getAdjustedRectPath} from './utils';

const b = block('bar-y');

export function renderBarY(
    elements: RenderLayerElements,
    preparedData: BarYShapesArgs,
    seriesOptions: BarYPluginOptions,
    dispatcher?: Dispatch<object>,
): () => void {
    const {shapes, svgLabels: dataLabels} = preparedData;
    const {hover: hoverOptions, inactive: inactiveOptions} = seriesOptions['bar-y']?.states ?? {};
    const svgElement = select(elements.plot);
    svgElement.selectAll('*').remove();
    const segmentSelection = svgElement
        .selectAll<SVGPathElement, PreparedBarYData>(`path.${b('segment')}`)
        .data(shapes)
        .join('path')
        .attr('d', (d) => getAdjustedRectPath(d))
        .attr('class', b('segment'))
        .attr('x', (d) => d.x)
        .attr('y', (d) => d.y)
        .attr('height', (d) => d.height)
        .attr('width', (d) => d.width)
        .attr('fill', (d) => d.color)
        .attr('opacity', (d) => d.opacity)
        .attr('cursor', (d) => d.series.cursor);

    const borderSelection = svgElement
        .selectAll<SVGPathElement, PreparedBarYData>(`path.${b('segment-border')}`)
        .data(shapes.filter((d) => d.borderWidth > 0))
        .join('path')
        .attr('d', (d) => getAdjustedRectBorderPath(d))
        .attr('class', b('segment-border'))
        .attr('fill', (d) => d.borderColor)
        .attr('fill-rule', 'evenodd')
        .attr('opacity', (d) => d.opacity)
        .attr('pointer-events', 'none');

    if (shapes.some((d) => d.series.grouping === false)) {
        // Keep each border next to its fill so later series cover both together.
        const borders = new Map<PreparedBarYData, SVGPathElement>();
        borderSelection.each(function (d) {
            borders.set(d, this);
        });
        segmentSelection.each(function (d) {
            const border = borders.get(d);
            if (border) {
                this.after(border);
            }
        });
    }

    const labels = renderDataLabels({
        container: select(elements.labelsPlot),
        data: dataLabels,
        className: b('label'),
    });
    const updateLabels = createSvgHoverUpdater(labels, (label) => label.series.id);

    function updateShapes(state: HoverState | null) {
        if (hoverOptions?.enabled) {
            segmentSelection.attr('fill', (d) => {
                const fillColor = d.color;

                if (state?.isHovered(d.data.y)) {
                    return (
                        color(fillColor)?.brighter(hoverOptions.brightness).toString() || fillColor
                    );
                }

                return fillColor;
            });
        }

        if (inactiveOptions?.enabled) {
            const getOpacity = (d: PreparedBarYData) =>
                d.opacity * (getInactiveOpacity(state, d.series.id) ?? 1);
            segmentSelection.attr('opacity', getOpacity);
            borderSelection.attr('opacity', getOpacity);
        }
    }

    function handleShapeHover(data?: PreparedBarYData[]) {
        const state = resolveSeriesHoverState(data, inactiveOptions, (item) => item.data.y);
        updateShapes(state);
        updateLabels(state);
        elements.onHoverStateChange?.(state);
    }

    dispatcher?.on('hover-shape.bar-y', handleShapeHover);

    return () => {
        dispatcher?.on('hover-shape.bar-y', null);
    };
}
