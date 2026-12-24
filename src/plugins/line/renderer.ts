import {color} from 'd3-color';
import type {Dispatch} from 'd3-dispatch';
import type {BaseType} from 'd3-selection';
import {select} from 'd3-selection';
import type {CurveFactory} from 'd3-shape';
import {line as lineGenerator} from 'd3-shape';

import type {RenderLayerElements} from '~core/series/plugin';
import {renderDataLabels} from '~core/shapes/data-labels';
import {createSvgHoverUpdater} from '~core/shapes/hover-opacity';
import type {HoverState} from '~core/shapes/hover-state';
import {resolveSeriesHoverState} from '~core/shapes/hover-state';
import {setActiveState} from '~core/shapes/utils';
import {getLineDashArray, getUniqId} from '~core/utils';
import {
    createGradientPaintResolver,
    getBrighterGradient,
    getGradientBBox,
} from '~core/utils/gradient';

import {block} from '../../utils';

import {getLinePathPointFilter, hasSmoothInterpolation} from './path';
import type {TooltipDataChunkLine} from './public-types';
import type {LinePluginOptions, PointData, PreparedLineData} from './types';

const b = block('line');

interface RenderLineElements extends RenderLayerElements {
    getCurveFactory: (interpolation?: PreparedLineData['interpolation']) => CurveFactory;
}

export function renderLine(
    elements: RenderLineElements,
    preparedData: PreparedLineData[],
    seriesOptions: LinePluginOptions,
    dispatcher?: Dispatch<object>,
): () => void {
    const {hover: hoverOptions, inactive: inactiveOptions} = seriesOptions.line?.states ?? {};
    const plotSvgElement = select(elements.plot);
    const line = lineGenerator<PointData>()
        .x((d) => d.x as number)
        .y((d) => d.y as number);

    plotSvgElement.selectAll('*').remove();
    const resolveGradientPaint = createGradientPaintResolver(elements.plot);
    const bounds = new Map(
        preparedData.map((data) => [
            data,
            data.gradientBBox === undefined
                ? getGradientBBox(data.points, hasSmoothInterpolation(data))
                : data.gradientBBox,
        ]),
    );
    const getStroke = (data: PreparedLineData, hovered = false, brightness?: number) => {
        const {gradient} = data.series;
        const state = hovered ? 'hover' : 'normal';
        const paintGradient =
            gradient && hovered ? getBrighterGradient(gradient, brightness) : gradient;

        return resolveGradientPaint({
            bbox: gradient ? (bounds.get(data) ?? null) : null,
            coords: data.gradientCoords,
            fallbackColor: data.color,
            gradient: paintGradient,
            id: `${data.id}-gradient-line-${state}`,
        });
    };
    const lineSelection = plotSvgElement
        .selectAll('path')
        .data(preparedData)
        .join('path')
        .attr('d', (d) =>
            line
                .defined(getLinePathPointFilter(d))
                .curve(elements.getCurveFactory(d.interpolation))(d.points),
        )
        .attr('clip-path', ({clipYRange}) => {
            if (!clipYRange) {
                return null;
            }
            const [top, bottom] = clipYRange;
            let id = `line-plot-${getUniqId()}`;
            while (elements.plot.ownerDocument.getElementById(id)) {
                id = `line-plot-${getUniqId()}`;
            }
            plotSvgElement
                .append('clipPath')
                .attr('id', id)
                .append('rect')
                .attr('width', '100%')
                .attr('y', top)
                .attr('height', bottom - top);
            return `url(#${id})`;
        })
        .attr('fill', 'none')
        .attr('stroke', (d) => getStroke(d))
        .attr('stroke-width', (d) => d.lineWidth)
        .attr('stroke-linejoin', (d) => d.linejoin)
        .attr('stroke-linecap', (d) => d.linecap)
        .attr('stroke-dasharray', (d) => getLineDashArray(d.dashStyle, d.lineWidth))
        .attr('opacity', (d) => d.opacity)
        .attr('cursor', (d) => d.series.cursor);

    const dataLabels = preparedData.flatMap((d) => d.svgLabels);

    const labels = renderDataLabels({
        container: select(elements.labelsPlot),
        data: dataLabels,
        className: b('label'),
    });
    const updateLabels = createSvgHoverUpdater(labels, (label) => label.series.id);

    const hoverEnabled = hoverOptions?.enabled;

    function updateShapes(state: HoverState | null) {
        lineSelection.datum((d, index, list) => {
            const elementSelection = select<BaseType, PreparedLineData>(list[index]);

            const hovered = Boolean(hoverEnabled && state?.isHovered(d.id));
            if (d.hovered !== hovered) {
                d.hovered = hovered;
                elementSelection.attr('stroke', (dSelection) => {
                    if (dSelection.series.gradient) {
                        return getStroke(dSelection, dSelection.hovered, hoverOptions?.brightness);
                    }
                    const initialColor = dSelection.color || '';
                    if (dSelection.hovered) {
                        return (
                            color(initialColor)?.brighter(hoverOptions?.brightness).toString() ||
                            initialColor
                        );
                    }
                    return initialColor;
                });
            }

            return setActiveState<PreparedLineData>({
                element: list[index],
                state: state?.inactive,
                normalOpacity: d.opacity,
                active: state?.isActive(d.id) ?? true,
                datum: d,
            });
        });
    }

    function handleShapeHover(data?: TooltipDataChunkLine[]) {
        const selected = data?.filter((d) => d.series.type === 'line');
        const state = resolveSeriesHoverState(selected, inactiveOptions);
        updateShapes(state);
        updateLabels(state);
        elements.onHoverStateChange?.(state);
    }

    const eventName = `hover-shape.line-${preparedData[0]?.id ?? 'unknown'}`;
    dispatcher?.on(eventName, handleShapeHover);

    return () => {
        dispatcher?.on(eventName, null);
    };
}
