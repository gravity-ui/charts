import type {PreparedRangeSlider} from '../axes/types';
import type {BrushSelection} from '../brush/types';
import type {PreparedChart} from '../chart/types';
import type {ChartScale} from '../scales/types';
import type {PreparedLegend} from '../series/types';
import {isBandScale} from '../utils';

import type {RangeSliderState} from './types';

export function getRangeSliderOffsetTop(args: {
    height: number;
    preparedChart: PreparedChart;
    preparedLegend: PreparedLegend | null;
    preparedRangeSlider: PreparedRangeSlider;
}) {
    const {height, preparedChart, preparedLegend, preparedRangeSlider} = args;
    const legendHeight = preparedLegend?.enabled ? (preparedLegend?.height ?? 0) : 0;
    const legendMargin = preparedLegend?.enabled ? (preparedLegend?.margin ?? 0) : 0;

    return (
        height -
        preparedRangeSlider.height -
        legendHeight -
        legendMargin -
        preparedChart.margin.bottom
    );
}

export function getRangeSliderSelection(args: {
    rangeSliderState?: RangeSliderState;
    xScale?: ChartScale;
}): BrushSelection | undefined {
    const {rangeSliderState, xScale} = args;

    if (!xScale || isBandScale(xScale)) {
        return undefined;
    }

    if (rangeSliderState) {
        return [xScale(rangeSliderState.min), xScale(rangeSliderState.max)];
    }

    // The full selection follows the overview's current range, including geometry padding.
    const range = xScale.range();
    return [Math.min(...range), Math.max(...range)];
}
