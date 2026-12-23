import {color} from 'd3-color';
import type {Dispatch} from 'd3-dispatch';
import {select} from 'd3-selection';

import type {RenderLayerElements} from '~core/series/plugin';
import {renderDataLabels} from '~core/shapes/data-labels';
import {createSvgHoverUpdater} from '~core/shapes/hover-opacity';
import type {HoverState} from '~core/shapes/hover-state';
import {resolveHoverState} from '~core/shapes/hover-state';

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
    const {hover: hoverOptions, inactive: inactiveOptions} = seriesOptions.treemap?.states ?? {};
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
    const labels = renderDataLabels({
        container: select(elements.labelsPlot),
        data: labelData,
        className: b('label'),
    });
    const updateLabels = createSvgHoverUpdater(labels, (label) => label.hoverKey);

    const eventName = `hover-shape.treemap`;

    function updateShapes(state: HoverState | null) {
        if (hoverOptions?.enabled) {
            rectSelection.attr('fill', (d) => {
                const initialColor = colors.get(d) ?? null;
                if (state?.isHovered(d.data) && initialColor) {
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
                state && !state.isActive(d.data)
                    ? (d.data.opacity ?? 1) * (state.inactive?.opacity ?? 1)
                    : (d.data.opacity ?? null),
            );
        }
    }

    function handleShapeHover(data?: TooltipDataChunk[]) {
        const selected = data?.find(
            (item): item is TooltipDataChunkTreemap =>
                item.series.type === 'treemap' && Boolean(item.closest),
        );
        const state = resolveHoverState(selected, inactiveOptions, (item) => item.data);
        updateShapes(state);
        updateLabels(state);
        elements.onHoverStateChange?.(state);
    }

    dispatcher?.on(eventName, handleShapeHover);

    return () => {
        dispatcher?.on(eventName, null);
    };
}
