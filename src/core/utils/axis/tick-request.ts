import type {PreparedAxis} from '../../axes/types';
import type {ChartScale} from '../../scales/types';
import type {AxisTickRequest} from '../../series/axis-contract';
import type {AxisSeriesData} from '../../series/axis-data';
import {getSeriesAxisTicks} from '../../series/axis-policies';

import {getTicksCountByPixelInterval, isBandScale} from './common';

export type TickArgs = {
    axis: PreparedAxis;
    scale: ChartScale;
    labelLineHeight: number;
} & ({series: AxisSeriesData} | {tickRequest: AxisTickRequest});

export function getAxisTickRequest(
    direction: 'x' | 'y',
    axis: PreparedAxis,
    scale: ChartScale,
    series: AxisSeriesData,
): AxisTickRequest {
    if (isBandScale(scale)) {
        return {};
    }
    const [start, end] = scale.range();
    const axisWidth = Math.abs(end - start);
    if (!axisWidth) {
        return {};
    }
    const count = getTicksCountByPixelInterval({axis, axisWidth});
    const request = getSeriesAxisTicks(series.groups, {
        getValues: () => (direction === 'x' ? series.getCoordinates() : series.domainValues),
        count,
    });
    if (request.values || request.count !== undefined) {
        return request;
    }
    return {count: count ?? (direction === 'x' ? series.getDefaultTickCount() : undefined)};
}
