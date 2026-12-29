import {getSymbol, renderDataLabels, resolveSeriesHoverState} from '@gravity-ui/charts/plugin';
import type {InteractionElement} from '@gravity-ui/charts/plugin';
import {color} from 'd3-color';
import {select} from 'd3-selection';
import {symbol} from 'd3-shape';

import type {BoxplotInteractionItem} from './public-types.js';
import {resolveOptions} from './series.js';
import type {Box, BoxplotPlugin, Segment} from './types.js';

const targets = new WeakMap<SVGGElement, InteractionElement<BoxplotInteractionItem>[]>();

export function getTargetElements({plot}: {plot: SVGGElement}) {
    return targets.get(plot) ?? [];
}

function line({start, end}: Segment) {
    return `M${start.join(',')}L${end.join(',')}`;
}

export const render: BoxplotPlugin['layers']['render'] = ({
    plot,
    labelsPlot,
    renderData,
    seriesOptions,
    dispatcher,
    onHoverStateChange,
}) => {
    plot.replaceChildren();
    const elements: InteractionElement<BoxplotInteractionItem>[] = [];
    targets.set(plot, elements);
    const {marker, median, hover, inactive} = resolveOptions(seriesOptions.boxplot);
    const markerPath = symbol()
        .type(getSymbol(marker.symbol))
        .size(Math.PI * marker.radius ** 2)();
    const groups = select(plot)
        .selectAll<SVGGElement, Box>('g')
        .data(renderData)
        .join('g')
        .attr('class', 'gcharts-boxplot__point')
        .attr('color', (box) => box.color)
        .style('cursor', (box) => box.series.cursor);
    groups.each(function (box) {
        const group = select(this);
        const item = {series: box.series, point: box.data};
        function add(element: SVGGeometryElement | null, part?: number) {
            if (element)
                elements.push({
                    element,
                    item: part === undefined ? item : {...item, outlierIndex: part},
                    part,
                });
        }
        if (box.whiskers.length) {
            add(
                group
                    .append('path')
                    .attr('class', 'gcharts-boxplot__whiskers')
                    .attr('d', box.whiskers.map(line).join(''))
                    .attr('fill', 'none')
                    .attr('stroke', 'currentColor')
                    .attr('stroke-width', box.whiskers[0].width)
                    .node(),
            );
        }
        if (box.height > 0) {
            add(
                group
                    .append('rect')
                    .attr('class', 'gcharts-boxplot__box')
                    .attr('x', box.x - box.width / 2)
                    .attr('y', Math.min(box.y.q1, box.y.q3))
                    .attr('width', box.width)
                    .attr('height', box.height)
                    .attr('rx', box.radius)
                    .attr('fill', 'currentColor')
                    .attr('fill-opacity', 0.24)
                    .attr('stroke', 'currentColor')
                    .attr('stroke-width', box.borderWidth)
                    .node(),
            );
        }
        if (box.median.width > 0) {
            add(
                group
                    .append('path')
                    .attr('class', 'gcharts-boxplot__median')
                    .attr('d', line(box.median))
                    .attr('fill', 'none')
                    .attr('stroke', median.lineColor)
                    .attr('stroke-width', box.median.width)
                    .node(),
            );
        }
        box.outliers.forEach((y, index) => {
            add(
                group
                    .append('path')
                    .attr('class', 'gcharts-boxplot__outlier')
                    .attr('d', markerPath)
                    .attr('transform', `translate(${box.x},${y})`)
                    .attr('fill', marker.color ?? 'currentColor')
                    .attr('stroke', marker.borderColor ?? 'currentColor')
                    .attr('stroke-width', marker.borderWidth)
                    .node(),
                index,
            );
        });
    });

    const labels = renderDataLabels({
        container: select(labelsPlot),
        data: renderData.flatMap((box) =>
            box.svgLabels.map((label) => ({...label, id: box.series.id})),
        ),
        className: 'gcharts-boxplot__label',
    }).attr('pointer-events', 'none');

    const handleHover = (
        items?: Array<{series: {id: string}; data: unknown; closest?: boolean}>,
    ) => {
        const selected = items?.find((i) => i.closest) ?? items?.[0];
        const state = resolveSeriesHoverState(selected, inactive, (i) => i.data);
        if (hover.enabled)
            groups.attr('color', (box) =>
                state?.isHovered(box.data)
                    ? (color(box.color)?.brighter(hover.brightness).toString() ?? box.color)
                    : box.color,
            );
        if (inactive.enabled) {
            const opacity = (id: string) => (state && !state.isActive(id) ? inactive.opacity : 1);
            groups.attr('opacity', (box) => opacity(box.series.id));
            labels.attr('opacity', (label) => opacity(label.id));
        }
        onHoverStateChange?.(state);
    };
    dispatcher?.on('hover-shape.boxplot', handleHover);
    return () => {
        dispatcher?.on('hover-shape.boxplot', null);
        targets.delete(plot);
    };
};
