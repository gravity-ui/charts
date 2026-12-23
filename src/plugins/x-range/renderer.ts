import {color} from 'd3-color';
import type {Dispatch} from 'd3-dispatch';
import {select} from 'd3-selection';

import type {RenderLayerElements} from '~core/series/plugin';
import {renderDataLabels} from '~core/shapes/data-labels';
import {createSvgHoverUpdater, getInactiveOpacity} from '~core/shapes/hover-opacity';
import type {HoverState} from '~core/shapes/hover-state';
import {resolveSeriesHoverState} from '~core/shapes/hover-state';
import {getRectPath} from '~core/shapes/utils';
import {getLineDashArray} from '~core/utils';

import {block} from '../../utils';

import type {PreparedXRangeData, XRangePluginOptions} from './types';
import {getXRangeBorderRadius} from './utils';

const b = block('x-range');

export function renderXRange(
    elements: RenderLayerElements,
    preparedData: PreparedXRangeData[],
    seriesOptions: XRangePluginOptions,
    dispatcher?: Dispatch<object>,
): () => void {
    const {hover: hoverOptions, inactive: inactiveOptions} = seriesOptions['x-range']?.states ?? {};
    const svgElement = select(elements.plot);
    svgElement.selectAll('*').remove();

    const segmentSelection = svgElement
        .selectAll(`path.${b('segment')}`)
        .data(preparedData)
        .join('path')
        .attr('d', (d) => {
            return getRectPath({
                x: d.x,
                y: d.y,
                width: d.width,
                height: d.height,
                borderRadius: getXRangeBorderRadius(d),
            }).toString();
        })
        .attr('class', b('segment'))
        .attr('fill', (d) => d.color)
        .attr('opacity', (d) => d.data.opacity ?? d.series.opacity)
        .attr('cursor', (d) => d.series.cursor);

    const borderSelection = svgElement
        .selectAll(`path.${b('segment-border')}`)
        .data(preparedData.filter((d) => d.series.borderWidth > 0))
        .join('path')
        .attr('d', (d) => {
            return getRectPath({
                x: d.x,
                y: d.y,
                width: d.width,
                height: d.height,
                borderRadius: getXRangeBorderRadius(d),
            }).toString();
        })
        .attr('class', b('segment-border'))
        .attr('fill', 'none')
        .attr('stroke', (d) => d.series.borderColor)
        .attr('stroke-width', (d) => d.series.borderWidth)
        .attr('stroke-dasharray', (d) =>
            getLineDashArray(d.series.borderDashStyle, d.series.borderWidth),
        )
        .attr('opacity', (d) => d.data.opacity ?? d.series.opacity)
        .attr('pointer-events', 'none');

    const svgLabels = preparedData.flatMap((d) => d.svgLabels);
    const labels = renderDataLabels({
        container: select(elements.labelsPlot),
        data: svgLabels,
        className: b('label'),
    });
    const updateLabels = createSvgHoverUpdater(labels, (label) => label.series.id);

    function updateShapes(state: HoverState | null) {
        if (hoverOptions?.enabled) {
            segmentSelection.attr('fill', (d) => {
                const fillColor = d.color;
                if (state?.isHovered(d.data)) {
                    return (
                        color(fillColor)?.brighter(hoverOptions.brightness).toString() || fillColor
                    );
                }
                return fillColor;
            });
        }

        if (inactiveOptions?.enabled) {
            const getOpacity = (d: PreparedXRangeData) =>
                getInactiveOpacity(state, d.series.id) ?? d.data.opacity ?? d.series.opacity;
            segmentSelection.attr('opacity', getOpacity);
            borderSelection.attr('opacity', getOpacity);
        }
    }

    function handleShapeHover(data?: PreparedXRangeData[]) {
        const state = resolveSeriesHoverState(data, inactiveOptions, (item) => item.data);
        updateShapes(state);
        updateLabels(state);
        elements.onHoverStateChange?.(state);
    }

    dispatcher?.on('hover-shape.x-range', handleShapeHover);

    return () => {
        dispatcher?.on('hover-shape.x-range', null);
    };
}
