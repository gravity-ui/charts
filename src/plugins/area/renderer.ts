import {color} from 'd3-color';
import type {Dispatch} from 'd3-dispatch';
import type {BaseType} from 'd3-selection';
import {select} from 'd3-selection';
import {area as areaGenerator, line as lineGenerator} from 'd3-shape';
import get from 'es-toolkit/compat/get';

import type {PreparedSeriesOptions} from '~core/series/types';
import {renderDataLabels} from '~core/shapes/data-labels';
import {setActiveState} from '~core/shapes/utils';
import {filterOverlappingLabels} from '~core/utils';
import {
    createGradientPaintResolver,
    getBrighterGradient,
    getGradientBBox,
} from '~core/utils/gradient';

import type {LabelData} from '../../types';
import {block} from '../../utils';

import type {TooltipDataChunkArea} from './public-types';
import type {PointData, PreparedAreaData} from './types';
import {getAreaBBox} from './utils';

const b = block('area');

export function renderArea(
    elements: {
        plot: SVGGElement;
        labelsPlot: SVGGElement;
    },
    preparedData: PreparedAreaData[],
    seriesOptions: PreparedSeriesOptions,
    allowOverlapDataLabels: boolean,
    dispatcher?: Dispatch<object>,
): () => void {
    const plotSvgElement = select(elements.plot);
    const hoverOptions = get(seriesOptions, 'area.states.hover');
    const inactiveOptions = get(seriesOptions, 'area.states.inactive');

    const line = lineGenerator<PointData>()
        .x((d) => d.x)
        .defined((d) => d.y !== null && !d.hiddenInLine)
        .y((d) => d.y as number);

    plotSvgElement.selectAll('*').remove();
    const resolveGradientPaint = createGradientPaintResolver(elements.plot);
    const lineBounds = new Map(
        preparedData.map((data) => [
            data,
            data.gradientBBox === undefined ? getGradientBBox(data.points) : data.gradientBBox,
        ]),
    );
    const fillBounds = new Map(
        preparedData.map((data) => [
            data,
            data.fillGradientBBox === undefined ? getAreaBBox(data.points) : data.fillGradientBBox,
        ]),
    );
    const getLineStroke = (data: PreparedAreaData, hovered = false, brightness?: number) => {
        const {gradient} = data.series;
        const state = hovered ? 'hover' : 'normal';
        const paintGradient =
            gradient && hovered ? getBrighterGradient(gradient, brightness) : gradient;

        return resolveGradientPaint({
            bbox: gradient ? (lineBounds.get(data) ?? null) : null,
            coords: data.gradientCoords,
            fallbackColor: data.color,
            gradient: paintGradient,
            id: `${data.id}-gradient-line-${state}`,
        });
    };
    const getAreaFill = (data: PreparedAreaData, hovered = false, brightness?: number) => {
        const {fillColor, fillGradient} = data.series;
        const state = hovered ? 'hover' : 'normal';
        const paintGradient =
            fillGradient && hovered ? getBrighterGradient(fillGradient, brightness) : fillGradient;

        return resolveGradientPaint({
            bbox: fillGradient ? (fillBounds.get(data) ?? null) : null,
            coords: data.fillGradientCoords,
            fallbackColor: fillColor,
            gradient: paintGradient,
            id: `${data.id}-gradient-area-${state}`,
        });
    };

    const shapeSelection = plotSvgElement
        .selectAll('shape')
        .data(preparedData)
        .join('g')
        .attr('class', b('series'))
        .attr('cursor', (d) => d.series.cursor);

    shapeSelection
        .append('path')
        .attr('class', b('line'))
        .attr('d', (d) => (d.geometry ? d.geometry.linePath : line(d.points)))
        .attr('fill', 'none')
        .attr('stroke', (d) => getLineStroke(d))
        .attr('stroke-width', (d) => d.width)
        .attr('stroke-linejoin', 'round')
        .attr('stroke-linecap', 'round');

    const area = areaGenerator<PointData>()
        .defined((d) => d.y !== null && !d.hiddenInLine)
        .x((d) => d.x)
        .y0((d) => d.y0)
        .y1((d) => d.y as number);
    shapeSelection
        .append('path')
        .attr('class', b('region'))
        .attr('d', (d) => (d.geometry ? d.geometry.areaPath : area(d.points)))
        .attr('fill', (d) => getAreaFill(d))
        .attr('opacity', (d) => d.opacity);

    let dataLabels = preparedData.reduce((acc, d) => {
        return acc.concat(d.svgLabels);
    }, [] as LabelData[]);

    if (!allowOverlapDataLabels) {
        dataLabels = filterOverlappingLabels(dataLabels);
    }

    const labelsSelection = renderDataLabels({
        container: select(elements.labelsPlot),
        data: dataLabels,
        className: b('label'),
    });

    const hoverEnabled = hoverOptions?.enabled;
    const inactiveEnabled = inactiveOptions?.enabled;

    function handleShapeHover(data?: TooltipDataChunkArea[]) {
        const selected = data?.filter((d) => d.series.type === 'area') || [];
        const selectedSeriesIds = selected.map((d) => d.series?.id);

        shapeSelection.datum((d, index, list) => {
            const elementSelection = select<BaseType, PreparedAreaData>(list[index]);

            const hovered = Boolean(hoverEnabled && selectedSeriesIds.includes(d.id));
            if (d.hovered !== hovered) {
                d.hovered = hovered;

                const getHoveredColor = (initialColor: string) => {
                    return d.hovered
                        ? color(initialColor)?.brighter(hoverOptions?.brightness).toString() ||
                              initialColor
                        : initialColor;
                };

                elementSelection
                    .selectAll(`.${b('line')}`)
                    .attr(
                        'stroke',
                        d.series.gradient
                            ? getLineStroke(d, d.hovered, hoverOptions?.brightness)
                            : getHoveredColor(d.color),
                    );
                elementSelection
                    .selectAll(`.${b('region')}`)
                    .attr(
                        'fill',
                        d.series.fillGradient
                            ? getAreaFill(d, d.hovered, hoverOptions?.brightness)
                            : getHoveredColor(d.series.fillColor),
                    );
            }

            return setActiveState<PreparedAreaData>({
                element: list[index],
                state: inactiveOptions,
                active: Boolean(
                    !inactiveEnabled ||
                    !selectedSeriesIds.length ||
                    selectedSeriesIds.includes(d.id),
                ),
                datum: d,
            });
        });

        labelsSelection.datum((d, index, list) => {
            return setActiveState<LabelData>({
                element: list[index],
                state: inactiveOptions,
                active: Boolean(
                    !inactiveEnabled ||
                    !selectedSeriesIds.length ||
                    selectedSeriesIds.includes(d.series.id),
                ),
                datum: d,
            });
        });
    }

    dispatcher?.on('hover-shape.area', handleShapeHover);

    return () => {
        dispatcher?.on('hover-shape.area', null);
    };
}
