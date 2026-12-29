import React from 'react';

import {pointer} from 'd3-selection';
import isEqual from 'es-toolkit/compat/isEqual';

import type {UseBrushProps} from '~core/brush/types';
import {getNormalizedSelection, isOneDimensionalSelection} from '~core/brush/utils';
import {getRangeSliderOffsetTop, getRangeSliderSelection} from '~core/range-slider/utils';
import type {ChartScale} from '~core/scales/types';
import {isBandScale} from '~core/utils';
import {createFontResolver} from '~core/utils/font';

import {useAsyncState} from '../../components/ChartInner/utils';
import {SeriesRegistryContext} from '../../components/SeriesRegistryContext';
import {getShapes} from '../useShapes';

import {EMPTY_PREPARED_SPLIT, prepareRangeSliderScales} from './prepare-scales';
import type {PreparedRangeSliderProps, UseRangeSliderProps} from './types';

export function useRangeSlider(props: UseRangeSliderProps): PreparedRangeSliderProps {
    const {
        svgContainer,
        activeLegendItems,
        boundsWidth,
        boundsOffsetLeft,
        clipPathId,
        height,
        htmlLayout,
        onUpdate,
        preparedChart,
        preparedLegend,
        legendConfig,
        preparedSeries,
        preparedSeriesOptions,
        preparedRangeSlider,
        rangeSliderState,
        width,
        xAxis,
        yAxis,
        gradientReference,
        onError,
    } = props;
    const registry = React.useContext(SeriesRegistryContext);
    const renderControllerRef = React.useRef<AbortController>();
    const prepare = React.useCallback(async () => {
        renderControllerRef.current?.abort();
        const controller = new AbortController();
        renderControllerRef.current = controller;
        const resolveFont = createFontResolver({svg: svgContainer});
        const {preparedXAxis, preparedYAxis, series, xScale, yScale} =
            await prepareRangeSliderScales({
                registry,
                resolveFont,
                activeLegendItems,
                boundsHeight: preparedRangeSlider.height,
                boundsWidth,
                height,
                preparedChart,
                preparedLegend,
                legendConfig,
                preparedSeries,
                preparedSeriesOptions,
                width,
                xAxis,
                yAxis,
            });
        const {shapes, rendering} = await getShapes({
            registry,
            resolveFont,
            signal: controller.signal,
            gradientReference,
            boundsHeight: preparedRangeSlider.height,
            boundsWidth,
            clipPathId,
            htmlLayout,
            isRangeSlider: true,
            series,
            seriesOptions: preparedSeriesOptions,
            split: EMPTY_PREPARED_SPLIT,
            xAxis: preparedXAxis,
            xScale,
            yAxis: preparedYAxis,
            yScale,
            chartNumberFormat: preparedChart.formats.number,
        });
        return {preparedXAxis, preparedYAxis, xScale, shapes, rendering};
    }, [
        registry,
        svgContainer,
        preparedRangeSlider.height,
        height,
        preparedChart,
        preparedLegend,
        legendConfig,
        preparedSeries,
        preparedSeriesOptions,
        width,
        xAxis,
        yAxis,
        boundsWidth,
        gradientReference,
        clipPathId,
        htmlLayout,
        activeLegendItems,
    ]);
    React.useEffect(() => () => renderControllerRef.current?.abort(), [prepare]);
    const {value: prepared, isReady} = useAsyncState<{
        preparedXAxis: PreparedRangeSliderProps['preparedXAxis'];
        preparedYAxis: PreparedRangeSliderProps['preparedYAxis'];
        xScale?: ChartScale;
        shapes: React.ReactElement[];
        rendering?: Promise<void>;
    }>({preparedXAxis: null, preparedYAxis: [], shapes: []}, prepare, true, onError);
    const {preparedXAxis, preparedYAxis, xScale, shapes, rendering} = prepared;
    const awaitRendering = React.useCallback(async () => {
        await rendering;
    }, [rendering]);
    const {isReady: renderingReady} = useAsyncState(undefined, awaitRendering, isReady, onError);
    const selection = React.useMemo(
        () => getRangeSliderSelection({rangeSliderState, xScale}),
        [rangeSliderState, xScale],
    );
    const offsetTop = getRangeSliderOffsetTop({
        height,
        preparedChart,
        preparedLegend,
        preparedRangeSlider,
    });

    const updateSelection = React.useCallback(
        (nextSelection: [number, number]) => {
            if (
                !xScale ||
                isBandScale(xScale) ||
                boundsWidth <= 0 ||
                isEqual(nextSelection, selection)
            ) {
                return;
            }

            const [start, end] = nextSelection;
            if (start <= 0 && end >= boundsWidth) {
                onUpdate(null);
                return;
            }

            onUpdate({min: Number(xScale.invert(start)), max: Number(xScale.invert(end))});
        },
        [boundsWidth, onUpdate, selection, xScale],
    );

    const onBrushEnd = React.useCallback<NonNullable<UseBrushProps['onBrushEnd']>>(
        function (_brushInstance, currentSelection) {
            if (isOneDimensionalSelection(currentSelection)) {
                updateSelection(currentSelection);
            }
        },
        [updateSelection],
    );

    const onOverlayClick = React.useCallback<
        NonNullable<PreparedRangeSliderProps['onOverlayClick']>
    >(
        function (event) {
            if (!isOneDimensionalSelection(selection)) {
                return;
            }

            const [x] = pointer(event, this);
            const selectionLength = selection[1] - selection[0];
            const normilizedSelection = getNormalizedSelection({
                selection: [x - selectionLength / 2, x + selectionLength / 2],
                width: boundsWidth,
            }) as [number, number];
            const normilizedSelectionLength = normilizedSelection[1] - normilizedSelection[0];
            const lengthDifference = Math.abs(normilizedSelectionLength - selectionLength);

            if (lengthDifference > 0) {
                if (normilizedSelection[0] === 0) {
                    normilizedSelection[1] = normilizedSelection[1] + lengthDifference;
                } else {
                    normilizedSelection[0] = normilizedSelection[0] - lengthDifference;
                }
            }

            updateSelection(normilizedSelection);
        },
        [selection, boundsWidth, updateSelection],
    );

    return {
        ...preparedRangeSlider,
        htmlLayout,
        onBrushEnd,
        offsetLeft: boundsOffsetLeft,
        offsetTop,
        onOverlayClick,
        preparedXAxis,
        preparedYAxis,
        selection,
        shapes,
        isReady: isReady && renderingReady,
        width: boundsWidth,
    };
}
