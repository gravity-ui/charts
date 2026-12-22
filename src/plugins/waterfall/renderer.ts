import {color} from 'd3-color';
import type {Dispatch} from 'd3-dispatch';
import {select} from 'd3-selection';
import {line as lineGenerator} from 'd3-shape';
import get from 'es-toolkit/compat/get';

import {DASH_STYLE} from '~core/constants';
import {renderDataLabels} from '~core/shapes/data-labels';
import {filterOverlappingLabels, getLineDashArray} from '~core/utils';

import type {LabelData} from '../../types';
import {block} from '../../utils';

import type {PreparedWaterfallData, WaterfallPluginOptions} from './types';
import {getWaterfallPointColor} from './utils';

const b = block('waterfall');

export function renderWaterfall(
    elements: {
        plot: SVGGElement;
        labelsPlot: SVGGElement;
    },
    preparedData: PreparedWaterfallData[],
    seriesOptions: WaterfallPluginOptions,
    allowOverlapDataLabels: boolean,
    dispatcher?: Dispatch<object>,
): () => void {
    const svgElement = select(elements.plot);
    const connectorSelector = `.${b('connector')}`;
    const hoverOptions = get(seriesOptions, 'waterfall.states.hover');
    const inactiveOptions = get(seriesOptions, 'waterfall.states.inactive');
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

    const labelSelection = renderDataLabels({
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

        if (inactiveOptions?.enabled) {
            const hoveredSeries = new Set(data?.map((d) => d.series.id));
            const isInactive = (id: string) => hoveredSeries.size > 0 && !hoveredSeries.has(id);
            rectSelection.attr('opacity', (d) =>
                isInactive(d.series.id) ? (inactiveOptions.opacity ?? null) : d.opacity,
            );
            labelSelection.attr('opacity', (d) =>
                isInactive(d.series.id) ? (inactiveOptions.opacity ?? null) : null,
            );
        }
    }

    dispatcher?.on('hover-shape.waterfall', handleShapeHover);

    return () => {
        dispatcher?.on('hover-shape.waterfall', null);
    };
}
