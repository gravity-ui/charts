import {group} from 'd3-array';

import type {PreparedYAxis} from '~core/axes/types';
import type {ChartScale} from '~core/scales/types';
import type {ChartNumberFormat} from '~core/types';
import {getDataCategoryValue, isBandScale} from '~core/utils';

import {getStackLabelGroups, getStackLabelValue} from '../stack-labels';
import type {StackLabelAnchor} from '../stack-labels';
import {resolveStackLabelsOptions} from '../stack-labels-options';

import type {BarYPluginOptions, PreparedBarYData} from './types';
import {getBarYRect} from './utils';

export function getBarYStackLabelAnchors(
    data: PreparedBarYData[],
    {
        xScale,
        boundsWidth,
        seriesOptions,
        yAxis,
        chartNumberFormat,
    }: {
        xScale: ChartScale;
        boundsWidth: number;
        seriesOptions: BarYPluginOptions;
        yAxis?: PreparedYAxis[];
        chartNumberFormat?: ChartNumberFormat;
    },
) {
    const anchors: StackLabelAnchor[] = [];
    const optionsBySeries = new Map(
        [...new Set(data.map((item) => item.series))].map((series) => [
            series,
            resolveStackLabelsOptions(
                seriesOptions['bar-y']?.stackLabels,
                series,
                chartNumberFormat,
            ),
        ]),
    );
    const [rangeStart, rangeEnd] = xScale.range();
    const reversed = rangeStart > rangeEnd;
    const valueScale = isBandScale(xScale) ? undefined : xScale;
    const stacks = group(
        data.filter((item) => optionsBySeries.get(item.series)?.includesPoint(item.data)),
        (item) =>
            JSON.stringify([
                item.series.stackId,
                yAxis?.[0]?.type === 'category'
                    ? getDataCategoryValue({
                          axisDirection: 'y',
                          categories: yAxis[0].categories ?? [],
                          data: item.data,
                      })
                    : item.data.y,
            ]),
    );
    for (const items of stacks.values()) {
        const options = optionsBySeries.get(items[0].series)?.options;
        if (!options) {
            continue;
        }

        const groups = getStackLabelGroups(items, (item) => item.data.x, options.mode);
        for (const {
            points,
            edgePoints,
            negative,
            total: axisTotal,
            hasSeparateNegativeGroup,
        } of groups) {
            const total = getStackLabelValue({
                options,
                points,
                axisTotal,
                hasSeparateNegativeGroup,
                getPoint: (item) => item.data,
            });
            if (total === undefined) continue;

            const perSign = options.mode === 'perSign';
            const isZeroGroup = perSign && axisTotal === 0;
            const extendsRight = negative === reversed;
            const anchorPoints =
                perSign && items[0].series.stacking === 'normal' && !isZeroGroup
                    ? edgePoints.filter((item) => item.data.x !== 0)
                    : edgePoints;
            const outer = anchorPoints.reduce((end, item) =>
                (extendsRight ? item.x + item.width > end.x + end.width : item.x < end.x)
                    ? item
                    : end,
            );
            const percentStack = items[0].series.stacking === 'percent';
            const rect = percentStack ? getBarYRect(outer) : outer;
            let x = extendsRight ? rect.x + rect.width : rect.x;
            if (isZeroGroup && outer.series.stacking === 'normal' && valueScale) {
                x = valueScale(0);
            }

            if (percentStack) {
                x = Math.max(0, Math.min(boundsWidth, x));
            }
            anchors.push({
                options,
                x,
                y: outer.y + outer.height / 2,
                total,
                direction: extendsRight ? 'right' : 'left',
                plotIndex: 0,
            });
        }
    }
    return anchors;
}
