import type {AxisDomain, AxisScale} from 'd3-axis';
import type {ScaleBand, ScaleLinear, ScaleTime} from 'd3-scale';
import get from 'es-toolkit/compat/get';

import type {PreparedXAxis, PreparedYAxis} from '~core/axes/types';
import type {ChartScale} from '~core/scales/types';
import {getBarBandContentSize, getBarWidth} from '~core/shapes/bar-width';
import type {ChartNumberFormat} from '~core/types';
import {
    getDataCategoryValue,
    getLabelsSize,
    getTextSizeFn,
    getTextWithElipsis,
    isPointDataLabelEnabled,
} from '~core/utils';
import {getBandSize} from '~core/utils/band-size';
import {getFormattedValue, resolveValueFormatLang} from '~core/utils/format';

import type {HtmlItem, LabelData} from '../../types';

import {xRangeDefaults} from './defaults';
import type {PreparedXRangeSeries} from './prepared-series';
import type {PreparedXRangeData, XRangePluginOptions} from './types';

interface PrepareXRangeDataArgs {
    options: XRangePluginOptions['x-range'];
    series: PreparedXRangeSeries[];
    xAxis: PreparedXAxis;
    xScale: ChartScale;
    yAxis: PreparedYAxis[];
    yScale: (ChartScale | undefined)[];
    boundsWidth?: number;
    isRangeSlider?: boolean;
    chartNumberFormat?: ChartNumberFormat;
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
        chartNumberFormat,
    } = args;

    if (!yScale) {
        return [];
    }

    const categories = yAxis[0].categories ?? [];
    const domain =
        yAxis[0].type === 'category'
            ? yScale.domain()
            : series.flatMap((s) => s.data.map((point) => Number(point.y)));
    const bandSize = getBandSize({domain, scale: yScale as AxisScale<AxisDomain>});
    const barSize = getBarWidth(
        getBarBandContentSize(bandSize),
        args.options?.barPadding ?? xRangeDefaults.barPadding,
        args.options?.barMaxWidth ?? xRangeDefaults.barMaxWidth,
    );

    const result: PreparedXRangeData[] = [];

    series.forEach((s) => {
        s.data.forEach((d) => {
            let center: number;

            if (yAxis[0].type === 'category') {
                const bandScale = yScale as ScaleBand<string>;
                const yCategory = getDataCategoryValue({axisDirection: 'y', categories, data: d});

                if (!bandScale.domain().includes(yCategory)) {
                    return;
                }

                center = (bandScale(yCategory) || 0) + bandSize / 2;
            } else {
                const linearScale = yScale as
                    | ScaleLinear<number, number>
                    | ScaleTime<number, number>;
                if (d.y === undefined) {
                    return;
                }
                center = linearScale(Number(d.y));
            }

            let xStart: number;
            let xEnd: number;

            if (xAxis.type === 'category') {
                // x-range on a category x-axis is unusual but supported
                const xBandScale = xScale as ScaleBand<string>;
                const xCategories = get(xAxis, 'categories', [] as string[]);
                const startCategory = getDataCategoryValue({
                    axisDirection: 'x',
                    categories: xCategories,
                    data: {x: d.x0},
                });
                const endCategory = getDataCategoryValue({
                    axisDirection: 'x',
                    categories: xCategories,
                    data: {x: d.x1},
                });
                xStart = xBandScale(startCategory) || 0;
                xEnd = (xBandScale(endCategory) || 0) + xBandScale.bandwidth();
            } else {
                const linearScale = xScale as
                    | ScaleLinear<number, number>
                    | ScaleTime<number, number>;
                xStart = linearScale(Number(d.x0));
                xEnd = linearScale(Number(d.x1));
            }

            const width = xEnd - xStart;
            if (width <= 0) {
                return;
            }

            result.push({
                x: xStart,
                y: center - barSize / 2,
                width,
                height: barSize,
                color: d.color || s.color,
                data: d,
                series: s,
                htmlLabels: [],
                svgLabels: [],
                markers: [],
                getHoverMarkers: () => [],
                annotations: [],
            });
        });
    });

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

        const content = getFormattedValue({
            value: item.data.label,
            ...dataLabels,
            format: resolveValueFormatLang(dataLabels.format, chartNumberFormat),
        });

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
            const htmlItem: HtmlItem = {
                content,
                size: {width, height},
                style: dataLabels.style,
                x: visibleCenterX - width / 2,
                y: item.y + item.height / 2 - height / 2,
            };
            item.htmlLabels.push(htmlItem);
        } else {
            if (!textSizeFnCache.has(dataLabels.style)) {
                textSizeFnCache.set(dataLabels.style, getTextSizeFn({style: dataLabels.style}));
            }
            const getTextSize =
                textSizeFnCache.get(dataLabels.style) ?? getTextSizeFn({style: dataLabels.style});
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
