import isEqual from 'es-toolkit/compat/isEqual';

import {setXAxisLabelSettings} from '~core/axes/x-axis';
import {getHorizontalAxisOffsets} from '~core/layout/chart-dimensions';
import {getSplit} from '~core/layout/split';
import {getChartDimensions, isAxisRelatedSeries} from '~core/utils';
import type {FontResolver} from '~core/utils/font';

import type {RangeSliderState, ZoomState} from '../../hooks';
import {getAxes} from '../../hooks/useAxis';
import {createScalesAfterFonts} from '../../hooks/useAxisScales';
import type {ChartData} from '../../types';

import {recalculateYAxisLabelsWidth} from './utils';

type AxisArgs = Parameters<typeof getAxes>[0];

interface Args extends AxisArgs {
    resolveFont?: FontResolver;
    split?: ChartData['split'];
    rangeSliderState?: RangeSliderState;
    zoomState?: Partial<ZoomState>;
}

/** Use the same axis and plot layout for the visible chart and its full-series paint reference. */
export async function prepareAxisLayout(args: Args) {
    let {xAxis, yAxis} = await getAxes(args);

    const calculate = async () => {
        const {boundsWidth, boundsHeight} = getChartDimensions({
            registry: args.registry,
            height: args.height,
            width: args.width,
            margin: args.preparedChart.margin,
            preparedLegend: args.preparedLegend,
            preparedSeries: args.preparedSeries,
            preparedYAxis: yAxis,
            preparedXAxis: xAxis,
            legendConfig: args.legendConfig,
        });
        const split = await getSplit({
            split: args.split,
            boundsHeight,
            chartWidth: args.width,
        });
        const scales = args.preparedSeries.some((s) => isAxisRelatedSeries(s, args.registry))
            ? await createScalesAfterFonts({
                  registry: args.registry,
                  resolveFont: args.resolveFont,
                  yDomainValues: args.yDomainValues,
                  boundsWidth,
                  boundsHeight,
                  series: args.preparedSeries,
                  split,
                  xAxis,
                  yAxis,
                  rangeSliderState: args.rangeSliderState,
                  zoomState: args.zoomState,
                  seriesOptions: args.preparedSeriesOptions,
              })
            : {
                  xScale: undefined,
                  yScale: undefined,
                  xGeometryAdjusted: false,
                  changedYAxes: undefined,
              };
        return {boundsWidth, boundsHeight, split, xAxis, yAxis, ...scales};
    };

    let layout = await calculate();
    const adjustedYAxis = await recalculateYAxisLabelsWidth({
        registry: args.registry,
        yDomainValues: args.yDomainValues,
        seriesData: args.preparedSeries,
        yAxis,
        yScale: layout.yScale,
        changedYAxes: layout.changedYAxes,
    });
    if (!isEqual(yAxis, adjustedYAxis)) {
        yAxis = adjustedYAxis;
        layout = await calculate();
    }

    if (xAxis?.labels.enabled && layout.xGeometryAdjusted) {
        const adjustedXAxis = {...xAxis, labels: {...xAxis.labels}};
        const offsets = getHorizontalAxisOffsets({
            preparedYAxis: yAxis,
            preparedLegend: args.preparedLegend,
            legendConfig: args.legendConfig,
        });
        await setXAxisLabelSettings({
            registry: args.registry,
            axis: adjustedXAxis,
            scale: layout.xScale,
            seriesData: args.preparedSeries.filter((series) => series.visible),
            width: layout.boundsWidth,
            axisLabels: args.xAxis?.labels,
            labelBounds: {leftOverflow: offsets.left, rightOverflow: offsets.right},
        });
        if (xAxis.labels.height !== adjustedXAxis.labels.height) {
            xAxis = adjustedXAxis;
            return calculate();
        }
        return {...layout, xAxis: adjustedXAxis};
    }

    return layout;
}
