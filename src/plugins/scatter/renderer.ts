import type {Dispatch} from 'd3-dispatch';
import type {BaseType} from 'd3-selection';
import {select} from 'd3-selection';

import type {RenderLayerElements} from '~core/series/plugin';
import {renderDataLabels} from '~core/shapes/data-labels';
import {createSvgHoverUpdater} from '~core/shapes/hover-opacity';
import type {HoverState} from '~core/shapes/hover-state';
import {resolveSeriesHoverState} from '~core/shapes/hover-state';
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
    const {hover: hoverOptions, inactive: inactiveOptions} = seriesOptions.scatter?.states ?? {};
    const svgElement = select(elements.plot);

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
    const updateLabels = createSvgHoverUpdater(labels, (label) => label.series.id);

    const hoverEnabled = hoverOptions?.enabled;

    function updateShapes(state: HoverState | null) {
        selection.datum((d, index, list) => {
            const elementSelection = select<BaseType, MarkerData>(list[index]);

            const hovered = Boolean(
                hoverEnabled &&
                d.point.series.marker.states.hover.enabled &&
                state?.isHovered(d.point.data),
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

            if (inactiveOptions?.enabled) {
                setActiveState<MarkerData>({
                    element: list[index],
                    state: state?.inactive,
                    normalOpacity: d.point.opacity,
                    active: state?.isActive(d.point.series.id) ?? true,
                    datum: d,
                });
            }
            return d;
        });
    }

    function handleShapeHover(data?: TooltipDataChunk[]) {
        const selected = data?.find(
            (d): d is TooltipDataChunkScatter => d.series.type === 'scatter' && Boolean(d.closest),
        );
        const state = resolveSeriesHoverState(selected, inactiveOptions, (item) => item.data);
        updateShapes(state);
        updateLabels(state);
        elements.onHoverStateChange?.(state);
    }

    dispatcher?.on('hover-shape.scatter', handleShapeHover);

    return () => {
        dispatcher?.on('hover-shape.scatter', null);
    };
}
