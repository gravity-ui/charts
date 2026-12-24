import {color} from 'd3-color';
import type {Dispatch} from 'd3-dispatch';
import {select} from 'd3-selection';
import {line as lineGenerator} from 'd3-shape';

import {DASH_STYLE} from '~core/constants';
import type {RenderLayerElements} from '~core/series/plugin';
import {renderDataLabels} from '~core/shapes/data-labels';
import {createSvgHoverUpdater, getInactiveOpacity} from '~core/shapes/hover-opacity';
import type {HoverState} from '~core/shapes/hover-state';
import {resolveSeriesHoverState} from '~core/shapes/hover-state';
import {filterOverlappingLabels, getLineDashArray} from '~core/utils';

import type {LabelData} from '../../types';
import {block} from '../../utils';

import type {PreparedWaterfallData, WaterfallPluginOptions} from './types';
import {getWaterfallPointColor} from './utils';

const b = block('waterfall');

export function renderWaterfall(
    elements: RenderLayerElements,
    preparedData: PreparedWaterfallData[],
    seriesOptions: WaterfallPluginOptions,
    allowOverlapDataLabels: boolean,
    dispatcher?: Dispatch<object>,
): () => void {
    const {hover: hoverOptions, inactive: inactiveOptions} = seriesOptions.waterfall?.states ?? {};
    const svgElement = select(elements.plot);
    svgElement.selectAll('*').remove();
    const rectSelection = svgElement
        .selectAll('allRects')
        .data(preparedData)
        .join('rect')
        .attr('class', b('segment'))
        .attr('x', (d) => d.x)
        .attr('y', (d) => d.y)
        .attr('height', (d) => d.height)
        .attr('width', (d) => d.width)
        .attr('fill', (d) => getWaterfallPointColor(d.data, d.series))
        .attr('opacity', (d) => d.opacity)
        .attr('cursor', (d) => d.series.cursor);

    let dataLabels = preparedData.map((d) => d.label).filter(Boolean) as LabelData[];
    if (!allowOverlapDataLabels) {
        dataLabels = filterOverlappingLabels(dataLabels);
    }

    const labels = renderDataLabels({
        container: select(elements.labelsPlot),
        data: dataLabels,
        className: b('label'),
    });
    const updateLabels = createSvgHoverUpdater(labels, (label) => label.series.id);

    const connectorSelection = renderConnectors();

    function renderConnectors() {
        if (!preparedData[0]?.series.connectors.enabled) {
            return undefined;
        }

        const line = lineGenerator();
        const connectors = preparedData.flatMap((to, index) => {
            const from = preparedData[index - 1];
            return from && from.data.index === to.previousIndex && Number.isFinite(from.endY)
                ? [{from, to}]
                : [];
        });
        return svgElement
            .selectAll(`.${b('connector')}`)
            .data(connectors)
            .join('path')
            .attr('class', b('connector'))
            .attr('d', ({from, to}) =>
                line([
                    [from.x, from.endY],
                    [to.x + to.width, from.endY],
                ]),
            )
            .attr('stroke-width', 1)
            .attr('stroke-dasharray', getLineDashArray(DASH_STYLE.Dash, 1));
    }

    function updateShapes(state: HoverState | null) {
        if (hoverOptions?.enabled) {
            rectSelection.attr('fill', (d) => {
                const fillColor = getWaterfallPointColor(d.data, d.series);
                if (state?.isHovered(d.data.x)) {
                    return (
                        color(fillColor)?.brighter(hoverOptions.brightness).toString() || fillColor
                    );
                }
                return fillColor;
            });
        }

        if (inactiveOptions?.enabled) {
            rectSelection.attr(
                'opacity',
                (d) => getInactiveOpacity(state, d.series.id) ?? d.opacity,
            );
            connectorSelection?.attr(
                'opacity',
                ({from, to}) =>
                    getInactiveOpacity(state, from.series.id) ??
                    getInactiveOpacity(state, to.series.id),
            );
        }
    }

    function handleShapeHover(data?: PreparedWaterfallData[]) {
        const state = resolveSeriesHoverState(data, inactiveOptions, (item) => item.data.x);
        updateShapes(state);
        updateLabels(state);
        elements.onHoverStateChange?.(state);
    }

    dispatcher?.on('hover-shape.waterfall', handleShapeHover);

    return () => {
        dispatcher?.on('hover-shape.waterfall', null);
    };
}
