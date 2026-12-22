import {color} from 'd3-color';
import type {Dispatch} from 'd3-dispatch';
import {select} from 'd3-selection';
import get from 'es-toolkit/compat/get';

import {renderDataLabels} from '~core/shapes/data-labels';

import {block} from '../../utils';

import type {TooltipDataChunkTreemap, TreemapSeriesData} from './public-types';
import type {PreparedTreemapData, TreemapPluginOptions} from './types';

const b = block('treemap');

export function renderTreemap(
    elements: {
        plot: SVGGElement;
        labelsPlot: SVGGElement;
    },
    preparedData: PreparedTreemapData,
    seriesOptions: TreemapPluginOptions,
    dispatcher?: Dispatch<object>,
): () => void {
    const svgElement = select(elements.plot);
    svgElement.selectAll('*').remove();
    const {labelData, htmlLabels, leaves, colors, series} = preparedData;
    const leaf = svgElement
        .selectAll('g')
        .data(leaves)
        .join('g')
        .attr('transform', (d) => `translate(${d.x0},${d.y0})`)
        .attr('cursor', series.cursor);
    const rectSelection = leaf
        .append('rect')
        .attr('id', (d) => d.id || d.name)
        .attr('opacity', (d) => d.data.opacity ?? null)
        .attr('fill', (d) => colors.get(d) ?? null)
        .attr('width', (d) => d.x1 - d.x0)
        .attr('height', (d) => d.y1 - d.y0);
    const labelSelection = renderDataLabels({
        container: select(elements.labelsPlot),
        data: labelData,
        className: b('label'),
    });

    const eventName = `hover-shape.treemap`;
    const hoverOptions = get(seriesOptions, 'treemap.states.hover');
    const inactiveOptions = get(seriesOptions, 'treemap.states.inactive');

    function updateLabelOpacity(hoveredData?: TreemapSeriesData) {
        const getOpacity = (nodeData: TreemapSeriesData) =>
            hoveredData && hoveredData !== nodeData ? (inactiveOptions?.opacity ?? null) : null;

        labelSelection.attr('opacity', (d) => getOpacity(d.nodeData));
        for (const {elementRef, nodeData, style} of htmlLabels) {
            if (elementRef.current) {
                elementRef.current.style.opacity = String(
                    getOpacity(nodeData) ?? style?.opacity ?? '',
                );
            }
        }
    }

    // React can reuse the same portal elements when the chart data changes.
    if (htmlLabels.length) updateLabelOpacity();

    function handleShapeHover(data?: TooltipDataChunkTreemap[]) {
        const hoveredData = data?.[0]?.data;
        if (hoverOptions?.enabled) {
            rectSelection.attr('fill', (d) => {
                const initialColor = colors.get(d) ?? null;
                if (hoveredData === d.data && initialColor) {
                    return (
                        color(initialColor)?.brighter(hoverOptions.brightness).toString() ||
                        initialColor
                    );
                }
                return initialColor;
            });
        }

        if (inactiveOptions?.enabled) {
            rectSelection.attr('opacity', (d) =>
                hoveredData && hoveredData !== d.data
                    ? (d.data.opacity ?? 1) * (inactiveOptions.opacity ?? 1)
                    : (d.data.opacity ?? null),
            );
            updateLabelOpacity(hoveredData);
        }
    }

    dispatcher?.on(eventName, handleShapeHover);

    return () => {
        dispatcher?.on(eventName, null);
    };
}
