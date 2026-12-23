import type {
    PrepareShapeDataArgs,
    PrepareShapeDataResult,
    RenderShapesArgs,
} from '~core/series/plugin';
import {defineSeriesPlugin} from '~core/series/seriesRegistry';
import {getTooltipXValue, getTooltipYValue} from '~core/tooltip/utils';
import {filterPoints} from '~core/zoom/filter-data';

import {waterfallDefaults} from './defaults';
import {getTooltipData} from './get-tooltip-data';
import {getTargetElements, prepareNearestData} from './interaction';
import type {WaterfallInteractionItem} from './interaction-types';
import {getWaterfallIntervals, resolveWaterfallIntervals} from './intervals';
import {prepareWaterfallData} from './prepare-data';
import {prepareWaterfallPoints, prepareWaterfallSeries} from './prepare-waterfall-series';
import type {PreparedWaterfallSeries} from './prepared-series';
import type {WaterfallSeries} from './public-types';
import {renderWaterfall} from './renderer';
import type {PreparedWaterfallData, WaterfallPluginOptions, WaterfallTooltipChunk} from './types';
import {getWaterfallPointRole} from './utils';
import {validateWaterfallSeries} from './validation';

import './styles.scss';

function isPreparedWaterfallSeries(
    series: WaterfallSeries | PreparedWaterfallSeries,
): series is PreparedWaterfallSeries {
    return 'fullData' in series;
}

async function prepareShapeData(
    args: PrepareShapeDataArgs<PreparedWaterfallSeries, WaterfallPluginOptions>,
): Promise<PrepareShapeDataResult<PreparedWaterfallData[]>> {
    const {series, seriesOptions, boundsWidth, xAxis, xScale, yAxis, yScale} = args;

    if (!xAxis || !xScale || !yScale?.length) {
        return {renderData: []};
    }

    const intervals = getWaterfallIntervals(series);

    const data = await prepareWaterfallData({
        resolveFont: args.resolveFont,
        series,
        intervals,
        seriesOptions,
        boundsWidth,
        xAxis,
        xScale,
        yAxis: yAxis ?? [],
        yScale,
    });

    return {renderData: data};
}

export const waterfallPlugin = defineSeriesPlugin<{
    raw: WaterfallSeries;
    prepared: PreparedWaterfallSeries;
    shape: PreparedWaterfallData;
    options: WaterfallPluginOptions;
    tooltipChunk: WaterfallTooltipChunk;
    interaction: WaterfallInteractionItem;
}>()({
    type: 'waterfall',
    series: {
        optionsDefaults: waterfallDefaults,
        validate: validateWaterfallSeries,
        prepare: prepareWaterfallSeries,
    },
    axes: {
        y: {
            baseline: 0,
            getData: ({series}) => {
                const intervals = getWaterfallIntervals(series.filter(isPreparedWaterfallSeries));
                const values: number[] = [];
                for (const item of series) {
                    const prepared = isPreparedWaterfallSeries(item);
                    const points = prepared ? item.data : prepareWaterfallPoints(item);
                    const itemIntervals = prepared ? intervals : resolveWaterfallIntervals(points);
                    for (const point of points) {
                        const interval = itemIntervals.get(point);
                        if (interval) {
                            values.push(interval.start, interval.end);
                        }
                    }
                }
                return {domainValues: values};
            },
        },
    },
    colorScale: {
        getValue: (point) => (getWaterfallPointRole(point) === 'change' ? point.y : undefined),
    },
    layers: {
        getInactiveState: (options) => options.waterfall?.states?.inactive,
        prepareData: prepareShapeData,
        render: function ({
            plot,
            labelsPlot,
            opacityGroups,
            renderData,
            seriesOptions,
            dispatcher,
        }: RenderShapesArgs<PreparedWaterfallData[], WaterfallPluginOptions>) {
            const allowOverlap = renderData.some((d) => d.series.dataLabels.allowOverlap);
            return renderWaterfall(
                {plot, labelsPlot, opacityGroups},
                renderData,
                seriesOptions,
                allowOverlap,
                dispatcher,
            );
        },
    },
    zoom: {
        types: ['x', 'xy', 'y'],
        defaultType: 'x',
        filterData: ({series, viewport, seriesGroup}) => {
            const yRange = viewport.y.range;
            if (!yRange) {
                return filterPoints(series.data, viewport);
            }

            const intervals = getWaterfallIntervals(seriesGroup ?? [series]);
            const [min, max] = yRange;
            return filterPoints(series.data, viewport, {
                isYInRange: (point) => {
                    const interval = intervals.get(point);
                    return Boolean(
                        interval &&
                        min <= max &&
                        Math.min(interval.start, interval.end) <= max &&
                        Math.max(interval.start, interval.end) >= min,
                    );
                },
            });
        },
    },
    interaction: {
        prepareNearestData,
        getTargetElements,
    },
    tooltip: {
        prepareData: getTooltipData,
        getValue: (args) => {
            const {data, subTotal} = args.item;
            return getWaterfallPointRole(data) === 'change' ? getTooltipYValue(args) : subTotal;
        },
        header: {
            getValue: getTooltipXValue,
            axis: 'x',
            getPointGroupEnabled: ({data, series}) =>
                'subtotal' in series && getWaterfallPointRole(data) === 'subtotal'
                    ? series.subtotal?.tooltip?.enabled
                    : undefined,
        },
        rows: ({data}) => {
            const role = getWaterfallPointRole(data);
            if (role !== 'change') {
                return [
                    {
                        id: role === 'total' ? 'totals' : 'subtotal',
                        cells: [
                            {
                                id: 'name',
                                source: role === 'total' ? () => 'Total' : 'series.name',
                                align: 'start',
                            },
                            {
                                id: 'value',
                                source: 'subTotal',
                                align: 'end',
                            },
                        ],
                    },
                ];
            }

            return [
                {
                    id: 'default',
                    cells: [
                        {
                            id: 'name',
                            source: 'series.name',
                            align: 'start',
                        },
                        {
                            id: 'value',
                            source: 'data.y',
                            align: 'end',
                        },
                    ],
                },
                {
                    id: 'subtotal',
                    cells: [
                        {
                            id: 'name',
                            source: () => 'Subtotal',
                            align: 'start',
                        },
                        {
                            id: 'value',
                            source: 'subTotal',
                            align: 'end',
                        },
                    ],
                },
            ];
        },
    },
});
