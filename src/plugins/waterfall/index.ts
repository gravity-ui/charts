import type {
    PrepareShapeDataArgs,
    PrepareShapeDataResult,
    RenderShapesArgs,
    SeriesPlugin,
} from '~core/series/plugin';
import {getTooltipXValue, getTooltipYValue} from '~core/tooltip/utils';
import type {CustomFormatContext} from '~core/types';
import {filterOverlappingLabels} from '~core/utils';
import {filterPoints} from '~core/zoom/filter-data';

import type {WaterfallSeries} from '../../types';

import {waterfallDefaults} from './defaults';
import {getTooltipData} from './get-tooltip-data';
import {getTargetElements, prepareNearestData} from './interaction';
import {getWaterfallIntervals, resolveWaterfallIntervals} from './intervals';
import {prepareWaterfallData} from './prepare-data';
import {prepareWaterfallPoints, prepareWaterfallSeries} from './prepare-waterfall-series';
import type {PreparedWaterfallSeries} from './prepared-series';
import {renderWaterfall} from './renderer';
import type {PreparedWaterfallData, WaterfallTooltipChunk} from './types';
import {getWaterfallPointRole} from './utils';
import {validateWaterfallSeries} from './validation';

import './styles.scss';

function isPreparedWaterfallSeries(
    series: WaterfallSeries | PreparedWaterfallSeries,
): series is PreparedWaterfallSeries {
    return 'fullData' in series;
}

async function prepareShapeData(
    args: PrepareShapeDataArgs,
): Promise<PrepareShapeDataResult<PreparedWaterfallData>> {
    const {series, seriesOptions, boundsWidth, xAxis, xScale, yAxis, yScale} = args;

    if (!xAxis || !xScale || !yScale?.length) {
        return {renderData: [], interactionShapeData: []};
    }

    const waterfallSeries = series as PreparedWaterfallSeries[];
    const intervals = getWaterfallIntervals(waterfallSeries);

    const data = await prepareWaterfallData({
        series: waterfallSeries,
        intervals,
        seriesOptions,
        boundsWidth,
        xAxis,
        xScale,
        yAxis: yAxis ?? [],
        yScale,
    });

    const allowOverlap = data.some((d) => d.series.dataLabels.allowOverlap);
    if (!allowOverlap) {
        const filtered = filterOverlappingLabels(data.flatMap((d) => d.htmlLabels));
        const [first, ...rest] = data;
        if (first) {
            const filteredData = [
                {...first, htmlLabels: filtered},
                ...rest.map((d) => ({...d, htmlLabels: [] as typeof d.htmlLabels})),
            ];
            return {renderData: filteredData, interactionShapeData: filteredData};
        }
    }

    return {renderData: data, interactionShapeData: data};
}

export const waterfallPlugin = {
    type: 'waterfall',
    optionsDefaults: waterfallDefaults,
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
                        if (interval) values.push(interval.start, interval.end);
                    }
                }
                return {domainValues: values};
            },
        },
    },
    zoom: {
        types: ['x', 'xy', 'y'],
        defaultType: 'x',
        filterData: ({series, viewport, seriesGroup}) => {
            const waterfallSeries = series as PreparedWaterfallSeries;
            const yRange = viewport.y.range;
            if (!yRange) return filterPoints(waterfallSeries.data, viewport);

            const group = seriesGroup as readonly PreparedWaterfallSeries[] | undefined;
            const intervals = getWaterfallIntervals(group ?? [waterfallSeries]);
            const [min, max] = yRange;
            return filterPoints(waterfallSeries.data, viewport, {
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
    prepareSeries: prepareWaterfallSeries,
    validate: validateWaterfallSeries,
    getColorValue: (point) => (getWaterfallPointRole(point) === 'change' ? point.y : undefined),
    prepareShapeData,
    renderShapes: function ({
        plot,
        labelsPlot,
        preparedData,
        seriesOptions,
        dispatcher,
    }: RenderShapesArgs) {
        const data = preparedData as PreparedWaterfallData[];
        const allowOverlap = data.some((d) => d.series.dataLabels.allowOverlap);
        return renderWaterfall({plot, labelsPlot}, data, seriesOptions, allowOverlap, dispatcher);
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
} satisfies SeriesPlugin<
    WaterfallSeries,
    WaterfallTooltipChunk,
    CustomFormatContext,
    PreparedWaterfallData
>;
