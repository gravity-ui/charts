import React from 'react';

import type {Dispatch} from 'd3-dispatch';

import type {LayerRenderData} from '~core/series/plugin';
import type {RegisteredSeriesPlugin} from '~core/series/seriesRegistry';
import type {PreparedSeriesOptions} from '~core/series/types';
import {createOpacityGroups} from '~core/shapes/hover-opacity';
import type {SeriesShapeData, SvgLabel} from '~core/shapes/types';
import {registerInteractionLayer} from '~core/utils/chart-interaction';

import {block} from '../../utils';

import {AnnotationLayer} from './AnnotationLayer';
import {HtmlLayer} from './HtmlLayer';
import {MarkerLayer} from './MarkerLayer';

interface Props {
    boundsHeight: number;
    boundsWidth: number;
    clipPathId?: string;
    dispatcher?: Dispatch<object>;
    htmlLayout: HTMLElement | null;
    namespace: string;
    plugin: RegisteredSeriesPlugin;
    renderData: LayerRenderData;
    preparedData: SeriesShapeData[];
    svgLabels?: SvgLabel[];
    seriesOptions: PreparedSeriesOptions;
    isRangeSlider?: boolean;
    signal?: AbortSignal;
    onRenderComplete?: () => void;
    onRenderError?: (error: unknown) => void;
}

export const SeriesShapes = ({
    boundsHeight,
    boundsWidth,
    clipPathId,
    dispatcher,
    htmlLayout,
    namespace,
    plugin,
    renderData,
    preparedData,
    svgLabels,
    seriesOptions,
    isRangeSlider,
    signal,
    onRenderComplete,
    onRenderError,
}: Props) => {
    const b = block(plugin.type);
    const ref = React.useRef<SVGGElement>(null);
    const labelsRef = React.useRef<SVGGElement>(null);
    const markerRef = React.useRef<SVGGElement>(null);

    const inactive =
        dispatcher && !isRangeSlider ? plugin.layers.getInactiveState?.(seriesOptions) : undefined;
    const {opacityGroups, annotations, htmlLayerData} = React.useMemo(
        () => ({
            opacityGroups: inactive?.enabled ? createOpacityGroups(inactive) : null,
            annotations: preparedData.flatMap((d) => d.annotations),
            htmlLayerData: {htmlElements: preparedData.flatMap((d) => d.htmlLabels)},
        }),
        [preparedData, inactive],
    );

    React.useEffect(() => {
        if (!ref.current || !labelsRef.current) {
            return () => {};
        }
        let cancelled = false;
        const pending: Promise<void>[] = [];
        const plot = ref.current;
        const cleanup = plugin.layers.render({
            plot: ref.current,
            opacityGroups,
            labelsPlot: labelsRef.current,
            renderData,
            svgLabels,
            seriesOptions,
            boundsWidth,
            boundsHeight,
            dispatcher,
            registerCompletion: (completion) => pending.push(completion),
            signal,
        });
        Promise.all(pending).then(
            () => {
                if (!cancelled && !signal?.aborted) {
                    onRenderComplete?.();
                }
            },
            (error: unknown) => {
                if (!cancelled && !signal?.aborted) {
                    onRenderError?.(error);
                }
            },
        );
        const markers = markerRef.current;
        const interaction = plugin.interaction;
        const unregister =
            !isRangeSlider && markers && interaction
                ? registerInteractionLayer(plot, () =>
                      interaction.getTargetElements({plot, markers, renderData}),
                  )
                : undefined;
        return () => {
            cancelled = true;
            unregister?.();
            cleanup?.();
            opacityGroups?.clearLabels();
        };
    }, [
        boundsHeight,
        boundsWidth,
        dispatcher,
        plugin,
        opacityGroups,
        renderData,
        svgLabels,
        seriesOptions,
        isRangeSlider,
        onRenderComplete,
        onRenderError,
        signal,
    ]);

    return (
        <React.Fragment>
            <g
                ref={ref}
                className={b()}
                clipPath={clipPathId ? `url(#${clipPathId})` : undefined}
            />
            <MarkerLayer
                preparedData={preparedData}
                dispatcher={dispatcher}
                namespace={namespace}
                opacityGroups={opacityGroups}
                elementRef={markerRef}
            />
            <g
                ref={labelsRef}
                className={b('labels')}
                clipPath={clipPathId ? `url(#${clipPathId})` : undefined}
            />
            <AnnotationLayer
                annotations={annotations}
                boundsWidth={boundsWidth}
                boundsHeight={boundsHeight}
            />
            <HtmlLayer
                preparedData={htmlLayerData}
                htmlLayout={htmlLayout}
                opacityGroups={opacityGroups}
            />
        </React.Fragment>
    );
};
