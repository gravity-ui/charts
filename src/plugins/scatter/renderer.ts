import type {Dispatch} from 'd3-dispatch';
import type {BaseType} from 'd3-selection';
import {select} from 'd3-selection';
import get from 'es-toolkit/compat/get';

import type {RenderLayerElements} from '~core/series/plugin';
import {renderSeriesLabels} from '~core/shapes/data-labels';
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
    elements: RenderLayerElements,
    preparedData: PreparedScatterShapeData,
    seriesOptions: ScatterPluginOptions,
    dispatcher?: Dispatch<object>,
): () => void {
    const {opacityGroups} = elements;
    const svgElement = select(elements.plot);
    const hoverOptions = get(seriesOptions, 'scatter.states.hover');

    svgElement.selectAll('*').remove();

    const selection = svgElement
        .selectAll('path')
        .data(preparedData.shapes, shapeKey)
        .join('g')
        .call(renderMarker)
        .attr('opacity', (d) => d.point.opacity)
        .attr('cursor', (d) => d.point.series.cursor);

    renderSeriesLabels({
        opacityGroups,
        container: select(elements.labelsPlot),
        data: preparedData.svgLabels,
        className: (label) => (label.cluster ? clusterLabelClassName : pointLabelClassName),
    });

    const hoverEnabled = hoverOptions?.enabled;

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

            if (opacityGroups) {
                const isActive = Boolean(
                    !selectedSeriesId || selectedSeriesId === d.point.series.id,
                );
                setActiveState<MarkerData>({
                    element: list[index],
                    state: opacityGroups.inactive,
                    normalOpacity: d.point.opacity,
                    active: isActive,
                    datum: d,
                });
            }
            return d;
        });

        if (opacityGroups) {
            opacityGroups.update((key) =>
                selectedSeriesId && selectedSeriesId !== key
                    ? (opacityGroups.inactive.opacity ?? null)
                    : null,
            );
        }
    }

    dispatcher?.on('hover-shape.scatter', handleShapeHover);

    return () => {
        dispatcher?.on('hover-shape.scatter', null);
    };
}
