import type {BaseType, Selection, ValueFn} from 'd3-selection';

import {block} from '../../utils/cn';
import type {BaseTextStyle} from '../types/chart/base';

import type {OpacityGroups, OpacityLabel} from './hover-opacity';

import './data-labels.scss';

const dataLabelClassName = block('series-label')();

interface RenderableLabelData {
    text: string;
    lines?: string[];
    lineHeight?: number;
    x: number;
    y: number;
    textAnchor: 'start' | 'end' | 'middle';
    style: BaseTextStyle;
}

interface LabelRenderArgs<T, Datum> {
    /** Dedicated label groups whose contents are replaced on each render. */
    container: Selection<SVGGElement, Datum, BaseType, unknown>;
    data: T[] | ValueFn<SVGGElement, Datum, T[]>;
    className: string | ValueFn<SVGTextElement, T, string>;
}

export function renderSeriesLabels<T extends RenderableLabelData & OpacityLabel, Datum>(
    args: LabelRenderArgs<T, Datum> & {opacityGroups: OpacityGroups | null},
) {
    const labels = renderDataLabels(args);
    args.opacityGroups?.registerLabels(labels);
    return labels;
}

/**
 * Renders decorative SVG labels whose y coordinates use a hanging baseline.
 * Replaces all contents of the label containers. Render stack labels into a shared
 * container only after this call, otherwise they will be removed.
 */
export function renderDataLabels<T extends RenderableLabelData, Datum>(
    args: LabelRenderArgs<T, Datum>,
): Selection<SVGTextElement, T, SVGGElement, Datum> {
    const {container, data, className} = args;
    const labelClass: string | ValueFn<SVGTextElement, T, string> =
        typeof className === 'string'
            ? `${dataLabelClassName} ${className}`
            : function (label, index, group) {
                  return `${dataLabelClassName} ${className.call(this, label, index, group)}`;
              };

    container.selectAll('*').remove();

    return container
        .selectAll<SVGTextElement, T>('text')
        .data(data)
        .join('text')
        .html((d) => {
            if (d.lines?.length) {
                return d.lines
                    .map(
                        (line, i) =>
                            `<tspan x="${d.x}" dy="${i === 0 ? 0 : (d.lineHeight ?? 0)}">${line}</tspan>`,
                    )
                    .join('');
            }
            return d.text;
        })
        .attr('class', labelClass)
        .attr('x', (d) => d.x)
        .attr('y', (d) => d.y)
        .attr('text-anchor', (d) => d.textAnchor)
        .style('font-size', (d) => d.style.fontSize)
        .style('font-weight', (d) => d.style.fontWeight || null)
        .style('fill', (d) => d.style.fontColor || null);
}
