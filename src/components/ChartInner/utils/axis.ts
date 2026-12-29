import get from 'es-toolkit/compat/get';

import {getYAxisLabelMaxWidth} from '~core/axes/y-axis';
import type {ChartScale} from '~core/scales/types';
import type {AxisDomainValue} from '~core/series/plugin';
import type {SeriesRegistry} from '~core/series/seriesRegistry';
import type {PreparedSeries} from '~core/series/types';

import type {PreparedYAxis} from '../../../hooks';

export async function recalculateYAxisLabelsWidth(props: {
    yDomainValues?: AxisDomainValue[][];
    registry?: SeriesRegistry;
    seriesData: PreparedSeries[];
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
            const axisSeriesData = seriesData.filter((s) => get(s, 'yAxis', 0) === i && s.visible);

            if (axisSeriesData.length === 0) {
                continue;
            }

            const res = await getYAxisLabelMaxWidth({
                registry: props.registry,
                domainValues: props.yDomainValues?.[i],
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
