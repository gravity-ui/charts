import {color} from 'd3-color';
import type {Dispatch} from 'd3-dispatch';
import {select} from 'd3-selection';
import get from 'es-toolkit/compat/get';

import type {RenderLayerElements} from '~core/series/plugin';
import {renderSeriesLabels} from '~core/shapes/data-labels';

import type {TooltipDataChunk} from '../../types';
import {block} from '../../utils';

import type {TooltipDataChunkTreemap} from './public-types';
import type {PreparedTreemapData, TreemapPluginOptions} from './types';

const b = block('treemap');

export function renderTreemap(
    elements: RenderLayerElements,
    preparedData: PreparedTreemapData,
    seriesOptions: TreemapPluginOptions,
    dispatcher?: Dispatch<object>,
): () => void {
    const {opacityGroups} = elements;
    const svgElement = select(elements.plot);
    svgElement.selectAll('*').remove();
    const {labelData, leaves, colors, series} = preparedData;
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
    renderSeriesLabels({
        opacityGroups,
        container: select(elements.labelsPlot),
        data: labelData,
        className: b('label'),
    });

    const eventName = `hover-shape.treemap`;
    const hoverOptions = get(seriesOptions, 'treemap.states.hover');

    function handleShapeHover(data?: TooltipDataChunk[]) {
        const hoveredData = data?.find(
            (item): item is TooltipDataChunkTreemap =>
                item.series.type === 'treemap' && Boolean(item.closest),
        )?.data;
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

        if (opacityGroups) {
            rectSelection.attr('opacity', (d) =>
                hoveredData && hoveredData !== d.data
                    ? (d.data.opacity ?? 1) * (opacityGroups.inactive.opacity ?? 1)
                    : (d.data.opacity ?? null),
            );
            opacityGroups.update((key) =>
                hoveredData && hoveredData !== key
                    ? (opacityGroups.inactive.opacity ?? null)
                    : null,
            );
        }
    }

    dispatcher?.on(eventName, handleShapeHover);

    return () => {
        dispatcher?.on(eventName, null);
    };
}
