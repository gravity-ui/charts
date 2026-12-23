import {chartDataError} from '~core/i18n/errors';
import type {DomainAxis} from '~core/series/axis-contract';
import {getDomainPoints} from '~core/series/domain-points';
import type {
    PrepareShapeDataArgs,
    PrepareShapeDataResult,
    RenderShapesArgs,
} from '~core/series/plugin';
import {defineSeriesPlugin} from '~core/series/seriesRegistry';
import {getTooltipColorSymbol, getTooltipXValue} from '~core/tooltip/utils';
import {filterLayerLabels} from '~core/utils';
import {createGradientGeometryPreparer, getGradientGeometry} from '~core/utils/gradient-geometry';
import {
    validateAxisPlotValues,
    validateSeriesColor,
    validateXYSeries,
} from '~core/validation/helpers';
import {filterPoints} from '~core/zoom/filter-data';

import {CHART_ERROR_CODE} from '../../libs';
import {measureAutoBounds} from '../marker-axis-padding';

import {getAreaRangeAxisPadding} from './axis-padding';
import {areaRangeDefaults} from './defaults';
import {formatAreaRange, getAreaRangeWidth} from './format';
import {getTooltipData} from './get-tooltip-data';
import {getTargetElements, prepareNearestData} from './interaction';
import type {AreaRangeInteractionItem} from './interaction-types';
import {prepareAreaRangeSeries} from './prepare-area-range-series';
import {prepareAreaRangeData, projectAreaRangeData} from './prepare-data';
import type {PreparedAreaRangeSeries} from './prepared-series';
import type {AreaRangeSeries, AreaRangeSeriesData} from './public-types';
import {renderAreaRange} from './renderer';
import type {AreaRangePluginOptions, AreaRangeTooltipChunk, PreparedAreaRangeData} from './types';

function isAreaRangePointDefined(point: AreaRangeSeriesData) {
    return point.y0 !== null && point.y1 !== null;
}

function isAreaRangePointInYRange({y0, y1}: AreaRangeSeriesData, {range}: DomainAxis) {
    const [min, max] = range as readonly [number, number];
    return y0 !== null && y1 !== null && y0 <= max && y1 >= min;
}

export const areaRangePlugin = defineSeriesPlugin<{
    raw: AreaRangeSeries;
    prepared: PreparedAreaRangeSeries;
    shape: PreparedAreaRangeData;
    options: AreaRangePluginOptions;
    tooltipChunk: AreaRangeTooltipChunk;
    interaction: AreaRangeInteractionItem;
}>()({
    type: 'area-range',
    series: {
        optionsDefaults: areaRangeDefaults,
        validate: ({series, xAxis, yAxis}) => {
            validateAxisPlotValues({
                series: {...series, data: series.data.map((data) => ({x: data.x, y: data.y0}))},
                xAxis,
                yAxis,
            });
            validateXYSeries({
                series: {...series, data: series.data.map((data) => ({x: data.x, y: data.y0}))},
                xAxis,
                yAxis,
            });
            validateXYSeries({
                series: {...series, data: series.data.map((data) => ({x: data.x, y: data.y1}))},
                xAxis,
                yAxis,
            });
            validateSeriesColor({color: series.color, seriesName: series.name});
            validateSeriesColor({color: series.fillColor, seriesName: series.name});

            if (
                series.data.some(
                    (data) =>
                        data.y0 !== null && data.y1 !== null && Number(data.y0) > Number(data.y1),
                )
            ) {
                throw chartDataError(
                    CHART_ERROR_CODE.INVALID_DATA,
                    'label_invalid-area-range-bounds',
                    {
                        seriesName: series.name,
                    },
                );
            }
        },
        prepare: prepareAreaRangeSeries,
    },
    axes: {
        y: {
            getData: ({series, viewport}) => ({
                domainValues: series.flatMap((item) =>
                    getDomainPoints(item.data, viewport, {
                        isYInRange: isAreaRangePointInYRange,
                    }).flatMap((point) =>
                        point.y0 === null || point.y1 === null ? [] : [point.y0, point.y1],
                    ),
                ),
            }),
        },
    },
    measureBounds: (args) => measureAutoBounds(args, getAreaRangeAxisPadding),
    colorScale: {
        getValue: getAreaRangeWidth,
    },
    layers: {
        getInactiveState: (options) => options['area-range']?.states?.inactive,
        prepareData: async (
            args: PrepareShapeDataArgs<PreparedAreaRangeSeries, AreaRangePluginOptions>,
        ): Promise<PrepareShapeDataResult<PreparedAreaRangeData[]>> => {
            const {
                series,
                xAxis,
                xScale,
                yAxis,
                yScale,
                split,
                isOutsideBounds,
                isRangeSlider,
                otherLayers = [],
            } = args;

            if (!xAxis || !xScale || !yScale?.length || !split) {
                return {renderData: []};
            }

            const data = await prepareAreaRangeData({
                resolveFont: args.resolveFont,
                series,
                xAxis,
                xScale,
                yAxis: yAxis ?? [],
                yScale,
                split,
                isOutsideBounds: isOutsideBounds ?? (() => false),
                isRangeSlider,
            });
            const filteredData = filterLayerLabels(data, otherLayers);
            return {
                renderData: filteredData,
                gradientGeometry: getGradientGeometry(filteredData),
            };
        },
        prepareGradientGeometry: createGradientGeometryPreparer<
            PreparedAreaRangeSeries,
            AreaRangePluginOptions
        >(projectAreaRangeData),
        render: ({
            plot,
            labelsPlot,
            opacityGroups,
            renderData,
            seriesOptions,
            dispatcher,
        }: RenderShapesArgs<PreparedAreaRangeData[], AreaRangePluginOptions>) => {
            const allowOverlap = renderData.some((item) => item.series.dataLabels.allowOverlap);
            return renderAreaRange(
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
        filterData: ({series, viewport}) =>
            filterPoints(
                series.nullMode === 'connect'
                    ? series.data.filter(isAreaRangePointDefined)
                    : series.data,
                viewport,
                {
                    mode: 'path',
                    isDefined: isAreaRangePointDefined,
                    isYInRange: isAreaRangePointInYRange,
                    overlapsYRange: (from, to, {range}) => {
                        const [min, max] = range as readonly [number, number];
                        return (
                            Math.min(from.y0 ?? NaN, to.y0 ?? NaN) <= max &&
                            Math.max(from.y1 ?? NaN, to.y1 ?? NaN) >= min
                        );
                    },
                },
            ),
    },
    interaction: {
        prepareNearestData,
        getTargetElements,
    },
    tooltip: {
        prepareData: getTooltipData,
        getValue: ({item}) => getAreaRangeWidth(item.data),
        header: {getValue: getTooltipXValue, axis: 'x'},
        rows: [
            {
                id: 'default',
                cells: [
                    {
                        id: 'color',
                        source: 'color',
                        format: {
                            type: 'custom',
                            formatter: ({value}) => getTooltipColorSymbol({color: String(value)}),
                        },
                        width: '16px',
                    },
                    {id: 'name', source: 'series.name', align: 'start'},
                    {
                        id: 'value',
                        source: ({item}) => getAreaRangeWidth(item.data),
                        formatValue: ({item, format}) => {
                            const {y0, y1} = item.data;

                            return y0 === null || y1 === null
                                ? ''
                                : formatAreaRange({y0, y1, format});
                        },
                        align: 'end',
                    },
                ],
            },
        ],
    },
});
