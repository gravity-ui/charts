import get from 'es-toolkit/compat/get';

import {applyAxisPadding} from '~core/scales/axis-padding';
import type {ChartScale} from '~core/scales/types';
import {clusterYAxes} from '~core/scales/utils';
import {createXScale} from '~core/scales/x-scale';
import {createYScale} from '~core/scales/y-scale';
import type {AxisDomainValue} from '~core/series/plugin';
import type {SeriesRegistry} from '~core/series/seriesRegistry';
import type {PreparedSeriesOptions} from '~core/series/types';
import {getAxisHeight, getOnlyVisibleSeries} from '~core/utils';
import type {FontResolver} from '~core/utils/font';

import {getAutomaticTickValues} from '../../components/AxisY/utils';
import type {
    PreparedSeries,
    PreparedSplit,
    PreparedXAxis,
    PreparedYAxis,
    RangeSliderState,
    ZoomState,
} from '../../hooks';

export {createXScale} from '~core/scales/x-scale';
export {createYScale} from '~core/scales/y-scale';

interface Args {
    registry?: SeriesRegistry;
    resolveFont?: FontResolver;
    yDomainValues?: AxisDomainValue[][];
    seriesOptions?: PreparedSeriesOptions;
    boundsWidth: number;
    boundsHeight: number;
    series: PreparedSeries[];
    seriesToMeasure?: PreparedSeries[];
    xAxis: PreparedXAxis | null;
    yAxis: PreparedYAxis[];
    split: PreparedSplit;
    isRangeSlider?: boolean;
    rangeSliderState?: RangeSliderState;
    zoomState?: Partial<ZoomState>;
}

export const createScales = (args: Args) => {
    const {
        yDomainValues,
        seriesOptions,
        boundsWidth,
        boundsHeight,
        isRangeSlider,
        rangeSliderState,
        series,
        seriesToMeasure,
        split,
        xAxis,
        yAxis,
        zoomState,
    } = args;
    // For range slider: always use all series regardless of visibility so the slider domain
    // stays stable when the user hides/shows series via the legend.
    let visibleSeries = isRangeSlider ? series : getOnlyVisibleSeries(series);
    // Reassign to all series in case of all series unselected,
    // otherwise we will get an empty space without grid
    visibleSeries = visibleSeries.length === 0 ? series : visibleSeries;
    const axisHeight = getAxisHeight({boundsHeight, split});
    let index = 0;
    const yScale = clusterYAxes(yAxis).reduce(
        (acc, cluster) => {
            const [primaryAxis, secondaryAxis] = cluster;
            const primaryAxisSeries = series.filter((s) => {
                const seriesAxisIndex = get(s, 'yAxis', 0);
                return seriesAxisIndex === index;
            });
            const visiblePrimaryAxisSeries = getOnlyVisibleSeries(primaryAxisSeries);
            const primaryAxisScale = createYScale({
                registry: args.registry,
                domainValues: yDomainValues?.[index],
                axis: primaryAxis,
                boundsHeight: axisHeight,
                series: visiblePrimaryAxisSeries.length
                    ? visiblePrimaryAxisSeries
                    : primaryAxisSeries,
                zoomStateY: zoomState?.y?.[index],
            });
            acc.push(primaryAxisScale);
            index += 1;

            let primaryTicksCount: number | undefined;

            if (primaryAxisScale && secondaryAxis && !isRangeSlider) {
                primaryTicksCount = getAutomaticTickValues({
                    registry: args.registry,
                    domainValues: yDomainValues?.[index - 1],
                    axis: primaryAxis,
                    scale: primaryAxisScale,
                    labelLineHeight: primaryAxis.labels.lineHeight,
                    series: visiblePrimaryAxisSeries.length
                        ? visiblePrimaryAxisSeries
                        : primaryAxisSeries,
                }).length;
            }

            const secondAxisSeries = series.filter((s) => {
                const seriesAxisIndex = get(s, 'yAxis', 0);
                return seriesAxisIndex === index;
            });
            const visibleSecondAxisSeries = getOnlyVisibleSeries(secondAxisSeries);
            const secondaryAxisScale = secondaryAxis
                ? createYScale({
                      registry: args.registry,
                      domainValues: yDomainValues?.[index],
                      axis: secondaryAxis,
                      boundsHeight: axisHeight,
                      primaryAxis,
                      primaryTicksCount,
                      series: visibleSecondAxisSeries.length
                          ? visibleSecondAxisSeries
                          : secondAxisSeries,
                      zoomStateY: zoomState?.y?.[index],
                  })
                : undefined;
            if (secondaryAxisScale) {
                acc.push(secondaryAxisScale);
                index += 1;
            }
            return acc;
        },
        [] as (ChartScale | undefined)[],
    );

    const scales = {
        xScale: xAxis
            ? createXScale({
                  registry: args.registry,
                  axis: xAxis,
                  boundsWidth,
                  rangeSliderState,
                  series: visibleSeries,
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
            registry: args.registry,
            resolveFont: args.resolveFont,
            domainValues: yDomainValues,
            ...scales,
            xScale: scales.xScale,
            // The viewport and overview ignore configured X padding when the slider is enabled.
            xAxis: usesSliderScale ? {...xAxis, padding: undefined} : xAxis,
            yAxis: isRangeSlider ? yAxis.map((axis) => ({...axis, padding: undefined})) : yAxis,
            split,
            series,
            seriesToMeasure,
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
