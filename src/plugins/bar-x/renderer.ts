import {color} from 'd3-color';
import type {Dispatch} from 'd3-dispatch';
import {select} from 'd3-selection';

import type {RenderLayerElements} from '~core/series/plugin';
import {renderDataLabels} from '~core/shapes/data-labels';
import {createSvgHoverUpdater, getInactiveOpacity} from '~core/shapes/hover-opacity';
import type {HoverState} from '~core/shapes/hover-state';
import {resolveSeriesHoverState} from '~core/shapes/hover-state';

import {block} from '../../utils';

import type {BarXPluginOptions, PreparedBarXData} from './types';
import {getBarXPaths} from './utils';

const b = block('bar-x');

export function renderBarX(
    elements: RenderLayerElements,
    preparedData: PreparedBarXData[],
    seriesOptions: BarXPluginOptions,
    dispatcher?: Dispatch<object>,
): () => void {
    const {hover: hoverOptions, inactive: inactiveOptions} = seriesOptions['bar-x']?.states ?? {};
    const svgElement = select(elements.plot);
    svgElement.selectAll('*').remove();
    const shapes = preparedData.map((datum) => ({datum, paths: getBarXPaths(datum)}));
    const rectSelection = svgElement
        .selectAll<SVGPathElement, PreparedBarXData>(`path.${b('segment')}`)
        .data(shapes)
        .join('path')
        .attr('d', ({paths}) => paths.fill)
        .datum(({datum}) => datum)
        .attr('class', b('segment'))
        .attr('fill', (d) => d.data.color || d.series.color)
        .attr('opacity', (d) => d.opacity)
        .attr('cursor', (d) => d.series.cursor);

    const borderSelection = svgElement
        .selectAll<SVGPathElement, PreparedBarXData>(`path.${b('segment-border')}`)
        .data(shapes.filter(({paths}) => paths.border))
        .join('path')
        .attr('d', ({paths}) => paths.border)
        .datum(({datum}) => datum)
        .attr('class', b('segment-border'))
        .attr('fill', (d) => d.series.borderColor)
        .attr('fill-rule', 'evenodd')
        .attr('opacity', (d) => d.opacity)
        .attr('cursor', (d) => d.series.cursor);

    if (preparedData.some((d) => d.series.grouping === false)) {
        // Keep each border next to its fill so later series cover both together.
        const borders = new Map<PreparedBarXData, SVGPathElement>();
        borderSelection.each(function (d) {
            borders.set(d, this);
        });
        rectSelection.each(function (d) {
            const border = borders.get(d);
            if (border) {
                this.after(border);
            }
        });
    }

    const dataLabels = preparedData.map((d) => d.svgLabels).flat();

    const labels = renderDataLabels({
        container: select(elements.labelsPlot),
        data: dataLabels,
        className: b('label'),
    });
    const updateLabels = createSvgHoverUpdater(labels, (label) => label.series.id);

    function updateShapes(state: HoverState | null) {
        if (hoverOptions?.enabled) {
            rectSelection.attr('fill', (d) => {
                const fillColor = d.data.color || d.series.color;
                if (state?.isHovered(d.data.x)) {
                    return (
                        color(fillColor)?.brighter(hoverOptions.brightness).toString() || fillColor
                    );
                }
                return fillColor;
            });
        }

        if (inactiveOptions?.enabled) {
            const getOpacity = (d: PreparedBarXData) =>
                d.opacity * (getInactiveOpacity(state, d.series.id) ?? 1);
            rectSelection.attr('opacity', getOpacity);
            borderSelection.attr('opacity', getOpacity);
        }
    }

    function handleShapeHover(data?: PreparedBarXData[]) {
        const state = resolveSeriesHoverState(data, inactiveOptions, (item) => item.data.x);
        updateShapes(state);
        updateLabels(state);
        elements.onHoverStateChange?.(state);
    }

    dispatcher?.on('hover-shape.bar-x', handleShapeHover);

    return () => {
        dispatcher?.on('hover-shape.bar-x', null);
    };
}
