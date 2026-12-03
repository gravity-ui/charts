import type {PreparedSplit} from '~core/layout/split-types';

import {getAxes} from '../useAxis';
import {createScalesAfterFonts} from '../useAxisScales';

export const EMPTY_PREPARED_SPLIT: PreparedSplit = {
    plots: [],
    gap: 0,
};

type AxisArgs = Parameters<typeof getAxes>[0];

interface Args extends AxisArgs {
    boundsHeight: number;
    boundsWidth: number;
}

export async function prepareRangeSliderScales(args: Args) {
    const {boundsHeight, boundsWidth, preparedSeries, preparedSeriesOptions} = args;
    const {xAxis, yAxis} = await getAxes(args);
    const scales = await createScalesAfterFonts({
        boundsHeight,
        boundsWidth,
        isRangeSlider: true,
        series: preparedSeries,
        seriesOptions: preparedSeriesOptions,
        split: EMPTY_PREPARED_SPLIT,
        xAxis,
        yAxis,
    });
    return {preparedXAxis: xAxis, preparedYAxis: yAxis, ...scales};
}
