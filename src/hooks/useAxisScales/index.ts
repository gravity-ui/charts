import {applyAxisPadding} from '~core/scales/axis-padding';
import type {ChartScale} from '~core/scales/types';
import {clusterYAxes} from '~core/scales/utils';
import {createXScale} from '~core/scales/x-scale';
import {createYScale} from '~core/scales/y-scale';
import type {AxisLayoutData} from '~core/series/axis-data';
import type {PreparedSeriesOptions} from '~core/series/types';
import {getAxisHeight} from '~core/utils';
import type {FontResolver} from '~core/utils/font';

import {getAutomaticTickValues} from '../../components/AxisY/utils';
import type {
    PreparedSplit,
    PreparedXAxis,
    PreparedYAxis,
    RangeSliderState,
    ZoomState,
} from '../../hooks';

export {createXScale} from '~core/scales/x-scale';
export {createYScale} from '~core/scales/y-scale';

interface Args {
    axisData: AxisLayoutData;
    resolveFont?: FontResolver;
    seriesOptions?: PreparedSeriesOptions;
    boundsWidth: number;
    boundsHeight: number;
    xAxis: PreparedXAxis | null;
    yAxis: PreparedYAxis[];
    split: PreparedSplit;
    isRangeSlider?: boolean;
    rangeSliderState?: RangeSliderState;
    zoomState?: Partial<ZoomState>;
}

export const createScales = (args: Args) => {
    const {
        seriesOptions,
        axisData,
        boundsWidth,
        boundsHeight,
        isRangeSlider,
        rangeSliderState,
        split,
        xAxis,
        yAxis,
        zoomState,
    } = args;
    const axisHeight = getAxisHeight({boundsHeight, split});
    const yScale: (ChartScale | undefined)[] = new Array(yAxis.length);
    for (const [primary, secondary] of clusterYAxes(yAxis)) {
        const primaryAxis = yAxis[primary];
        const primaryScale = createYScale({
            axis: primaryAxis,
            boundsHeight: axisHeight,
            series: axisData.scaleY[primary],
            zoomStateY: zoomState?.y?.[primary],
        });
        yScale[primary] = primaryScale;
        if (secondary === undefined) {
            continue;
        }
        const primaryTicksCount =
            primaryScale && !isRangeSlider
                ? getAutomaticTickValues({
                      axis: primaryAxis,
                      scale: primaryScale,
                      labelLineHeight: primaryAxis.labels.lineHeight,
                      series: axisData.scaleY[primary],
                  }).length
                : undefined;
        yScale[secondary] = createYScale({
            axis: yAxis[secondary],
            boundsHeight: axisHeight,
            primaryAxis,
            primaryTicksCount,
            series: axisData.scaleY[secondary],
            zoomStateY: zoomState?.y?.[secondary],
        });
    }

    const scales = {
        xScale: xAxis
            ? createXScale({
                  axis: xAxis,
                  boundsWidth,
                  rangeSliderState,
                  series: axisData.scaleX,
                  zoomStateX: zoomState?.x,
              })
            : undefined,
        yScale,
    };
    let adjustments: ReturnType<typeof applyAxisPadding> | undefined;
    if (xAxis && scales.xScale) {
        const usesSliderScale = isRangeSlider || xAxis.rangeSlider?.enabled;
        const initializesPresetRange =
            !isRangeSlider &&
            rangeSliderState === undefined &&
            xAxis.rangeSlider?.enabled &&
            xAxis.rangeSlider.defaultRange?.size !== undefined;
        adjustments = applyAxisPadding({
            axisData,
            resolveFont: args.resolveFont,
            ...scales,
            xScale: scales.xScale,
            // The viewport and overview ignore configured X padding when the slider is enabled.
            xAxis: usesSliderScale ? {...xAxis, padding: undefined} : xAxis,
            yAxis: isRangeSlider ? yAxis.map((axis) => ({...axis, padding: undefined})) : yAxis,
            split,
            seriesOptions,
            fixedX: Boolean(zoomState?.x || rangeSliderState || initializesPresetRange),
            fixedY: yAxis.map((_, i) => Boolean(zoomState?.y?.[i])),
        });
    }
    return {
        ...scales,
        xGeometryAdjusted: adjustments?.xGeometryAdjusted ?? false,
        changedYAxes: adjustments?.changedYAxes,
    };
};

export async function createScalesAfterFonts(args: Args) {
    await document.fonts.ready;
    const scales = createScales(args);
    if (document.fonts.status !== 'loading') return scales;

    // Measuring a custom label may load a font that the axes did not use.
    await document.fonts.ready;
    return createScales(args);
}
