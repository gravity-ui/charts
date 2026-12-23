import {color} from 'd3-color';
import type {Dispatch} from 'd3-dispatch';
import {select} from 'd3-selection';
import {line as lineGenerator} from 'd3-shape';
import get from 'es-toolkit/compat/get';

import {DASH_STYLE} from '~core/constants';
import type {RenderLayerElements} from '~core/series/plugin';
import {renderSeriesLabels} from '~core/shapes/data-labels';
import {createSeriesHoverState} from '~core/shapes/utils';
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
    const {opacityGroups} = elements;
    const svgElement = select(elements.plot);
    const connectorSelector = `.${b('connector')}`;
    const hoverOptions = get(seriesOptions, 'waterfall.states.hover');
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

    renderSeriesLabels({
        opacityGroups,
        container: select(elements.labelsPlot),
        data: dataLabels,
        className: b('label'),
    });

    // Add the connector line between bars
    if (preparedData[0]?.series.connectors.enabled) {
        const line = lineGenerator();
        const connectors = preparedData.flatMap((to, index) => {
            const from = preparedData[index - 1];
            return from && from.data.index === to.previousIndex && Number.isFinite(from.endY)
                ? [{from, to}]
                : [];
        });
        svgElement
            .selectAll(connectorSelector)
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

    function handleShapeHover(data?: PreparedWaterfallData[]) {
        if (hoverOptions?.enabled) {
            const hoveredValues = new Set(data?.map((d) => d.data.x));
            rectSelection.attr('fill', (d) => {
                const fillColor = getWaterfallPointColor(d.data, d.series);
                if (hoveredValues.has(d.data.x)) {
                    return (
                        color(fillColor)?.brighter(hoverOptions.brightness).toString() || fillColor
                    );
                }
                return fillColor;
            });
        }

        if (opacityGroups) {
            const {getOpacity: resolveOpacity} = createSeriesHoverState(
                data,
                opacityGroups.inactive,
            );
            rectSelection.attr('opacity', (d) => resolveOpacity(d.series.id, d.opacity));
            opacityGroups.update(resolveOpacity);
        }
    }

    dispatcher?.on('hover-shape.waterfall', handleShapeHover);

    return () => {
        dispatcher?.on('hover-shape.waterfall', null);
    };
}
