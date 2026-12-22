import type {Dispatch} from 'd3-dispatch';
import type {BaseType} from 'd3-selection';
import {select} from 'd3-selection';
import get from 'es-toolkit/compat/get';

import {renderDataLabels} from '~core/shapes/data-labels';
import {
    getMarkerHaloVisibility,
    renderMarker,
    selectMarkerHalo,
    selectMarkerSymbol,
    setMarker,
} from '~core/shapes/marker';
import {setActiveState, shapeKey} from '~core/shapes/utils';

import type {TooltipDataChunk} from '../../types';
import {block} from '../../utils';

import type {TooltipDataChunkScatter} from './public-types';
import type {MarkerData, PreparedScatterShapeData, ScatterPluginOptions} from './types';

const b = block('scatter');
const pointLabelClassName = b('label');
const clusterLabelClassName = b('cluster-label');

export function renderScatter(
    elements: {
        plot: SVGGElement;
        labelsPlot: SVGGElement;
    },
    preparedData: PreparedScatterShapeData,
    seriesOptions: ScatterPluginOptions,
    dispatcher?: Dispatch<object>,
): () => void {
    const svgElement = select(elements.plot);
    const hoverOptions = get(seriesOptions, 'scatter.states.hover');
    const inactiveOptions = get(seriesOptions, 'scatter.states.inactive');

    svgElement.selectAll('*').remove();

    const selection = svgElement
        .selectAll('path')
        .data(preparedData.shapes, shapeKey)
        .join('g')
        .call(renderMarker)
        .attr('opacity', (d) => d.point.opacity)
        .attr('cursor', (d) => d.point.series.cursor);

    const labels = renderDataLabels({
        container: select(elements.labelsPlot),
        data: preparedData.svgLabels,
        className: (label) => (label.cluster ? clusterLabelClassName : pointLabelClassName),
    });

    const hoverEnabled = hoverOptions?.enabled;
    const inactiveEnabled = inactiveOptions?.enabled;

    function handleShapeHover(data?: TooltipDataChunk[]) {
        const selected = data?.find(
            (d): d is TooltipDataChunkScatter => d.series.type === 'scatter' && Boolean(d.closest),
        );
        const selectedDataItem = selected?.data;
        const selectedSeriesId = selected?.series?.id;

        selection.datum((d, index, list) => {
            const elementSelection = select<BaseType, MarkerData>(list[index]);

            const hovered = Boolean(
                hoverEnabled &&
                d.point.series.marker.states.hover.enabled &&
                d.point.data === selectedDataItem,
            );
            if (d.hovered !== hovered) {
                d.hovered = hovered;
                elementSelection.attr('z-index', hovered ? 999 : null);
                selectMarkerHalo(elementSelection).attr('visibility', getMarkerHaloVisibility);
                selectMarkerSymbol(elementSelection).call(setMarker, hovered ? 'hover' : 'normal');
            }

            if (hovered) {
                elementSelection.raise();
            }

            if (inactiveEnabled) {
                const isActive = Boolean(
                    !selectedSeriesId || selectedSeriesId === d.point.series.id,
                );
                setActiveState<MarkerData>({
                    element: list[index],
                    state: inactiveOptions,
                    normalOpacity: d.point.opacity,
                    active: isActive,
                    datum: d,
                });
            }
            return d;
        });

        if (inactiveEnabled) {
            labels.attr('opacity', (d) =>
                selectedSeriesId && selectedSeriesId !== d.series.id
                    ? (inactiveOptions.opacity ?? null)
                    : null,
            );
        }
    }

    dispatcher?.on('hover-shape.scatter', handleShapeHover);

    return () => {
        dispatcher?.on('hover-shape.scatter', null);
    };
}
