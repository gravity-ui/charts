import {group} from 'd3-array';

import type {PrepareShapeDataArgs} from '~core/series/plugin';
import {getDataCategoryValue, isBandScale} from '~core/utils';

import {getStackLabelGroups, getStackLabelValue} from '../stack-labels';
import type {StackLabelAnchor} from '../stack-labels';
import {resolveStackLabelsOptions} from '../stack-labels-options';

import type {PreparedBarXData} from './types';

export function getBarXStackLabelAnchors(data: PreparedBarXData[], args: PrepareShapeDataArgs) {
    const anchors: StackLabelAnchor[] = [];
    const optionsBySeries = new Map(
        [...new Set(data.map((item) => item.series))].map((series) => [
            series,
            resolveStackLabelsOptions(args.seriesOptions['bar-x'].stackLabels, series.stackLabels),
        ]),
    );
    const stacks = group(
        data.filter((item) => item.series.stacking && optionsBySeries.get(item.series)?.enabled),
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
        const options = optionsBySeries.get(items[0].series);
        if (!options?.enabled) continue;
        const yAxisIndex = items[0].series.yAxis;
        const plotIndex = args.yAxis?.[yAxisIndex]?.plotIndex ?? 0;
        const yScale = args.yScale?.[yAxisIndex];
        const groups = getStackLabelGroups(items, (item) => item.data.y, options.mode);
        for (const {points, edgePoints, total: axisTotal, hideZeroTotal} of groups) {
            const total =
                typeof options.aggregation === 'function'
                    ? getStackLabelValue(
                          options,
                          points.map((item) => item.data),
                          axisTotal,
                      )
                    : axisTotal;
            if (hideZeroTotal && total === 0) continue;

            const isZeroGroup = options.mode === 'perSign' && axisTotal === 0;
            const extendsUp = edgePoints[0].extendsUp;
            const outer = edgePoints.reduce((end, item) =>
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
