import type {PreparedSplit} from '~core/layout/split-types';
import {getOnlyVisibleSeries} from '~core/utils';
import type {FontResolver} from '~core/utils/font';

import {getAxes} from '../useAxis';
import {createScalesAfterFonts} from '../useAxisScales';

export const EMPTY_PREPARED_SPLIT: PreparedSplit = {
    plots: [],
    gap: 0,
};

type AxisArgs = Parameters<typeof getAxes>[0];

interface Args extends AxisArgs {
    resolveFont?: FontResolver;
    activeLegendItems: string[];
    boundsHeight: number;
    boundsWidth: number;
}

export async function prepareRangeSliderScales(args: Args) {
    const {activeLegendItems, boundsHeight, boundsWidth, preparedSeries, preparedSeriesOptions} =
        args;
    const visibleSeries = getOnlyVisibleSeries(preparedSeries).filter(
        (series) =>
            (!series.legend.enabled || activeLegendItems.includes(series.legend.groupId)) &&
            (!('rangeSlider' in series) || series.rangeSlider.visible),
    );
    const {xAxis, yAxis, axisData} = await getAxes({
        ...args,
        isRangeSlider: true,
        seriesToMeasure: visibleSeries,
    });
    const scales = await createScalesAfterFonts({
        axisData,
        resolveFont: args.resolveFont,
        boundsHeight,
        boundsWidth,
        isRangeSlider: true,
        seriesOptions: preparedSeriesOptions,
        split: EMPTY_PREPARED_SPLIT,
        xAxis,
        yAxis,
    });
    return {preparedXAxis: xAxis, preparedYAxis: yAxis, series: visibleSeries, ...scales};
}
