import {group} from 'd3-array';

import type {PrepareShapeDataArgs} from '~core/series/plugin';
import {getDataCategoryValue, isBandScale} from '~core/utils';

import type {StackLabelAnchor} from '../stack-labels';
import {getStackLabelGroups, getStackLabelValue} from '../stack-labels';
import {resolveStackLabelsOptions} from '../stack-labels-options';

import type {BarXPluginOptions, PreparedBarXData} from './types';

export function getBarXStackLabelAnchors(
    data: PreparedBarXData[],
    args: PrepareShapeDataArgs<unknown, BarXPluginOptions>,
) {
    const anchors: StackLabelAnchor[] = [];
    const optionsBySeries = new Map(
        [...new Set(data.map((item) => item.series))].map((series) => [
            series,
            resolveStackLabelsOptions(
                args.seriesOptions['bar-x']?.stackLabels,
                series,
                args.chartNumberFormat,
            ),
        ]),
    );
    const stacks = group(
        data.filter((item) => optionsBySeries.get(item.series)?.includesPoint(item.data)),
        (item) =>
            JSON.stringify([
                item.series.yAxis,
                item.series.stackId,
                args.xAxis?.type === 'category'
                    ? getDataCategoryValue({
                          axisDirection: 'x',
                          categories: args.xAxis.categories ?? [],
                          data: item.data,
                      })
                    : item.data.x,
            ]),
    );
    for (const items of stacks.values()) {
        const options = optionsBySeries.get(items[0].series)?.options;
        if (!options) {
            continue;
        }

        const yAxisIndex = items[0].series.yAxis;
        const plotIndex = args.yAxis?.[yAxisIndex]?.plotIndex ?? 0;
        const yScale = args.yScale?.[yAxisIndex];
        const groups = getStackLabelGroups(items, (item) => item.data.y, options.mode);
        for (const {points, edgePoints, total: axisTotal, hasSeparateNegativeGroup} of groups) {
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
            const anchorPoints =
                perSign && items[0].series.stacking === 'normal' && !isZeroGroup
                    ? edgePoints.filter((item) => item.data.y !== 0)
                    : edgePoints;
            const extendsUp = anchorPoints[0].extendsUp;
            const outer = anchorPoints.reduce((end, item) =>
                (extendsUp ? item.y < end.y : item.y + item.height > end.y + end.height)
                    ? item
                    : end,
            );
            let y = extendsUp ? outer.y : outer.y + outer.height;
            if (
                isZeroGroup &&
                outer.series.stacking === 'normal' &&
                yScale &&
                !isBandScale(yScale)
            ) {
                y = (args.split?.plots[plotIndex]?.top ?? 0) + yScale(0);
            }

            anchors.push({
                options,
                x: outer.x + outer.width / 2,
                y,
                total,
                direction: extendsUp ? 'top' : 'bottom',
                plotIndex,
            });
        }
    }
    return anchors;
}
