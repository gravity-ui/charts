import {getSymbol, renderDataLabels, resolveSeriesHoverState} from '@gravity-ui/charts/core';
import type {InteractionElement} from '@gravity-ui/charts/core';
import {color} from 'd3-color';
import {select} from 'd3-selection';
import {symbol} from 'd3-shape';

import {boxplotDefaults, getMarkerGeometry} from './defaults.js';
import type {BoxplotInteractionItem} from './public-types.js';
import type {Box, BoxplotPlugin, Segment} from './types.js';

const BOX_FILL_OPACITY = 0.24;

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
    const options = seriesOptions.boxplot;
    const marker = getMarkerGeometry(options);
    const lineColor = options?.median?.lineColor ?? boxplotDefaults.median.lineColor;
    const markerColor = options?.outliers?.marker?.color ?? 'currentColor';
    const markerBorderColor = options?.outliers?.marker?.borderColor ?? 'currentColor';
    const hover = {...boxplotDefaults.states.hover, ...options?.states?.hover};
    const inactive = {...boxplotDefaults.states.inactive, ...options?.states?.inactive};
    const markerPath = symbol()
        .type(getSymbol(marker.symbolType))
        .size(Math.PI * marker.radius ** 2)();
    const clips = new Set(renderData.map((box) => box.clip));
    for (const clip of clips) {
        if (!clip) {
            continue;
        }
        select(plot)
            .append('clipPath')
            .attr('id', clip.id)
            .append('rect')
            .attr('y', clip.top)
            .attr('width', clip.width)
            .attr('height', clip.height);
    }
    const groups = select(plot)
        .selectAll<SVGGElement, Box>('g')
        .data(renderData)
        .join('g')
        .attr('class', 'gcharts-boxplot__point')
        .attr('clip-path', (box) => (box.clip ? `url(#${box.clip.id})` : null))
        .attr('color', (box) => box.color)
        .style('cursor', (box) => box.series.cursor);
    groups.each(function (box) {
        const group = select(this);
        const item = {series: box.series, point: box.data};
        function add(element: SVGGeometryElement | null, part?: number) {
            if (element) {
                elements.push({
                    element,
                    item: part === undefined ? item : {...item, outlierIndex: part},
                    part,
                });
            }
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
        const {rect} = box;
        if (rect.height > 0) {
            add(
                group
                    .append('rect')
                    .attr('class', 'gcharts-boxplot__box')
                    .attr('x', rect.x)
                    .attr('y', rect.y)
                    .attr('width', rect.width)
                    .attr('height', rect.height)
                    .attr('rx', rect.borderRadius[0])
                    .attr('fill', 'currentColor')
                    .attr('fill-opacity', BOX_FILL_OPACITY)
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
                    .attr('stroke', lineColor)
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
                    .attr('fill', markerColor)
                    .attr('stroke', markerBorderColor)
                    .attr('stroke-width', marker.strokeWidth)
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
    });

    const handleHover = (
        items?: Array<{series: {id: string}; data: unknown; closest?: boolean}>,
    ) => {
        const selected = items?.find((i) => i.closest) ?? items?.[0];
        const state = resolveSeriesHoverState(selected, inactive, (i) => i.data);
        if (hover.enabled) {
            groups.attr('color', (box) =>
                selected?.series.id === box.series.id && state?.isHovered(box.data)
                    ? (color(box.color)?.brighter(hover.brightness).toString() ?? box.color)
                    : box.color,
            );
        }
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
