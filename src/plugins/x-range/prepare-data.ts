import type {ScaleBand, ScaleLinear, ScaleTime} from 'd3-scale';

import type {PreparedXAxis, PreparedYAxis} from '~core/axes/types';
import type {ChartScale} from '~core/scales/types';
import type {PreparedSeriesPeer} from '~core/series/plugin';
import {
    getDataCategoryValue,
    getLabelsSize,
    getTextSizeFn,
    getTextWithElipsis,
    isPointDataLabelEnabled,
} from '~core/utils';
import type {FontResolver} from '~core/utils/font';
import {getFormattedValue} from '~core/utils/format';

import type {LabelData} from '../../types';

import {getXRangeBandSize} from './axis-padding';
import {layoutXRangeIntervals} from './layout';
import type {XRangeInterval} from './layout';
import type {PreparedXRangeSeries} from './prepared-series';
import type {PreparedXRangeData, XRangePluginOptions} from './types';
import {createXRangeProjection} from './utils';

interface PrepareXRangeDataArgs {
    resolveFont?: FontResolver;
    options: XRangePluginOptions['x-range'];
    series: PreparedXRangeSeries[];
    allSeries?: readonly PreparedSeriesPeer[];
    xAxis: PreparedXAxis;
    xScale: ChartScale;
    yAxis: PreparedYAxis[];
    yScale: (ChartScale | undefined)[];
    boundsWidth?: number;
    isRangeSlider?: boolean;
}

export async function prepareXRangeData(
    args: PrepareXRangeDataArgs,
): Promise<PreparedXRangeData[]> {
    const {
        series,
        xAxis,
        xScale,
        yAxis,
        yScale: [yScale],
        boundsWidth,
        isRangeSlider,
    } = args;

    if (!yScale) {
        return [];
    }

    const categories = yAxis[0].categories ?? [];
    const bandSize = getXRangeBandSize(series, yScale, yAxis[0], args.allSeries);
    const project = createXRangeProjection(xAxis, xScale);
    const intervals: XRangeInterval[] = [];

    series.forEach((s) => {
        s.data.forEach((d) => {
            let center: number;
            let yValue: string | number;

            if (yAxis[0].type === 'category') {
                const bandScale = yScale as ScaleBand<string>;
                yValue = getDataCategoryValue({axisDirection: 'y', categories, data: d});
                const start = bandScale(yValue);
                if (start === undefined) {
                    return;
                }

                center = start + bandSize / 2;
            } else {
                const linearScale = yScale as
                    | ScaleLinear<number, number>
                    | ScaleTime<number, number>;
                if (d.y === undefined) {
                    return;
                }
                yValue = Number(d.y);
                center = linearScale(yValue);
            }

            const {x, width} = project(d);
            if (width <= 0) {
                return;
            }

            intervals.push({x, width, yValue, center, data: d, series: s});
        });
    });

    const result = layoutXRangeIntervals(intervals, series, bandSize, yScale.range(), args.options);
    const textSizeFnCache = new Map<object, ReturnType<typeof getTextSizeFn>>();

    for (let i = 0; i < result.length; i++) {
        const item = result[i];
        const {dataLabels} = item.series;

        if (
            isRangeSlider ||
            item.data.label === null ||
            !isPointDataLabelEnabled({data: item.data, series: item.series})
        ) {
            continue;
        }

        const content = getFormattedValue({value: item.data.label, ...dataLabels});

        const visibleStart = Math.max(0, item.x);
        const visibleEnd =
            boundsWidth === undefined
                ? item.x + item.width
                : Math.min(boundsWidth, item.x + item.width);
        const visibleWidth = visibleEnd - visibleStart;
        const visibleCenterX = visibleStart + visibleWidth / 2;

        if (dataLabels.html) {
            const {maxHeight: height, maxWidth: width} = await getLabelsSize({
                labels: [content],
                style: dataLabels.style,
                html: true,
            });
            item.htmlLabels.push({
                hoverKey: item.series.id,
                content,
                size: {width, height},
                style: dataLabels.style,
                x: visibleCenterX - width / 2,
                y: item.y + item.height / 2 - height / 2,
            });
        } else {
            let getTextSize = textSizeFnCache.get(dataLabels.style);
            if (!getTextSize) {
                getTextSize = getTextSizeFn({
                    style: dataLabels.style,
                    resolveFont: args.resolveFont,
                });
                textSizeFnCache.set(dataLabels.style, getTextSize);
            }
            const availableWidth = Math.max(0, visibleWidth - 2 * dataLabels.padding);
            const text = await getTextWithElipsis({
                text: content,
                getTextWidth: (s) => getTextSize(s).then((r) => r.width),
                maxWidth: availableWidth,
            });
            if (!text) {
                continue;
            }
            const {width, height, hangingOffset} = await getTextSize(text);
            const svgItem: LabelData = {
                text,
                size: {width, height, hangingOffset},
                style: dataLabels.style,
                textAnchor: 'middle',
                x: visibleCenterX,
                y: item.y + (item.height - height) / 2 + hangingOffset,
                series: item.series,
            };
            item.svgLabels.push(svgItem);
        }
    }

    return result;
}
