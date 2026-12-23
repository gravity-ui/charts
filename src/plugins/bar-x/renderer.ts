import {color} from 'd3-color';
import type {Dispatch} from 'd3-dispatch';
import {select} from 'd3-selection';
import get from 'es-toolkit/compat/get';

import type {RenderLayerElements} from '~core/series/plugin';
import {renderSeriesLabels} from '~core/shapes/data-labels';
import {createSeriesHoverState} from '~core/shapes/utils';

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
    const {opacityGroups} = elements;
    const svgElement = select(elements.plot);
    const hoverOptions = get(seriesOptions, 'bar-x.states.hover');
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

    renderSeriesLabels({
        opacityGroups,
        container: select(elements.labelsPlot),
        data: dataLabels,
        className: b('label'),
    });

    function handleShapeHover(data?: PreparedBarXData[]) {
        if (hoverOptions?.enabled) {
            const hoveredValues = new Set(data?.map((d) => d.data.x));
            rectSelection.attr('fill', (d) => {
                const fillColor = d.data.color || d.series.color;
                if (hoveredValues.has(d.data.x)) {
                    return (
                        color(fillColor)?.brighter(hoverOptions.brightness).toString() || fillColor
                    );
                }
                return fillColor;
            });
        }

        if (opacityGroups) {
            const {isActive, getOpacity} = createSeriesHoverState(data, opacityGroups.inactive);
            const newOpacity = (d: PreparedBarXData) =>
                isActive(d.series.id)
                    ? d.opacity
                    : d.opacity * (opacityGroups.inactive.opacity ?? 1);
            rectSelection.attr('opacity', newOpacity);
            borderSelection.attr('opacity', newOpacity);
            opacityGroups.update(getOpacity);
        }
    }

    dispatcher?.on('hover-shape.bar-x', handleShapeHover);

    return () => {
        dispatcher?.on('hover-shape.bar-x', null);
    };
}
