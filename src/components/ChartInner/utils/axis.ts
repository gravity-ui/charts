import {getYAxisLabelMaxWidth} from '~core/axes/y-axis';
import type {ChartScale} from '~core/scales/types';
import type {AxisSeriesData} from '~core/series/axis-data';

import type {PreparedYAxis} from '../../../hooks';

export async function recalculateYAxisLabelsWidth(props: {
    seriesData: AxisSeriesData[];
    yAxis: PreparedYAxis[];
    yScale?: (ChartScale | undefined)[];
    changedYAxes?: ReadonlySet<PreparedYAxis>;
}) {
    const {seriesData, yAxis, yScale} = props;
    const axisIndexesToRecalculateMap: Map<number, number> = new Map();

    for (let i = 0; i < yAxis.length; i++) {
        const axis = yAxis[i];
        const scale = yScale?.[i];

        if (!scale) {
            continue;
        }

        if (axis.startOnTick || axis.endOnTick || props.changedYAxes?.has(axis)) {
            const axisSeriesData = seriesData[i];
            if (!axisSeriesData.groups.length) {
                continue;
            }

            const res = await getYAxisLabelMaxWidth({
                axis,
                seriesData: axisSeriesData,
                scale,
            });

            const width = Math.min(res.width, axis.labels.maxWidth);
            if (width > axis.labels.width) {
                axisIndexesToRecalculateMap.set(i, width);
            }
        }
    }

    return yAxis.map((axis, i) => {
        const width = axisIndexesToRecalculateMap.get(i);

        if (width) {
            const axisWithRecalculatedLabels = {
                ...axis,
                labels: {...axis.labels, width},
            };

            return axisWithRecalculatedLabels;
        }

        return axis;
    });
}
