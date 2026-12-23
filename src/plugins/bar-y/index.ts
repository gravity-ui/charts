import type {
    PrepareShapeDataArgs,
    PrepareShapeDataResult,
    RenderShapesArgs,
} from '~core/series/plugin';
import {defineSeriesPlugin} from '~core/series/seriesRegistry';
import {getStackedDomainValues} from '~core/series/stacked-domain';
import {getSeriesStackId} from '~core/series/utils';
import {getTooltipColorSymbol, getTooltipXValue, getTooltipYValue} from '~core/tooltip/utils';
import {
    validateAxisPlotValues,
    validatePercentStackingValues,
    validateStacking,
    validateXYSeries,
} from '~core/validation/helpers';
import {filterPoints} from '~core/zoom/filter-data';

import {getBarDomainData} from '../bar-domain';
import {validateBarGrouping} from '../bar-grouping';
import {validateBarLabelPlacement} from '../bar-label-placement';
import {validateBarOpacity} from '../bar-opacity';
import {validateBarMaxWidth, validateBarPadding} from '../bar-sizing';
import {prepareStackLabels, renderStackLabels} from '../stack-labels';
import {validateStackLabelsOptions} from '../stack-labels-options';
import {getPercentStackDomain} from '../stacked-axis';

import {barYDefaults} from './defaults';
import {getTooltipData} from './get-tooltip-data';
import {getTargetElements, prepareNearestData} from './interaction';
import type {BarYInteractionItem} from './interaction-types';
import {prepareBarYSeries} from './prepare-bar-y-series';
import {filterBarYDataLabels, measureBarYBounds, prepareBarYData} from './prepare-data';
import type {PreparedBarYSeries} from './prepared-series';
import type {BarYFormatContext, BarYSeries} from './public-types';
import {renderBarY} from './renderer';
import {getBarYStackLabelAnchors} from './stack-labels';
import type {BarYPluginOptions, BarYShapesArgs, BarYTooltipChunk, PreparedBarYData} from './types';

async function prepareShapeData(
    args: PrepareShapeDataArgs<PreparedBarYSeries, BarYPluginOptions>,
): Promise<PrepareShapeDataResult<[] | BarYShapesArgs>> {
    const {series, seriesOptions, xAxis, xScale, yAxis, yScale, boundsHeight, boundsWidth} = args;

    if (!xAxis || !xScale || !yScale?.length) {
        return {renderData: []};
    }

    const data = await prepareBarYData({
        resolveFont: args.resolveFont,
        series,
        seriesOptions,
        boundsWidth,
        boundsHeight,
        xAxis,
        xScale,
        yAxis: yAxis ?? [],
        yScale,
    });

    const svgLabels = await prepareStackLabels({
        ...args,
        anchors: args.isRangeSlider
            ? []
            : getBarYStackLabelAnchors(data.shapes, {
                  xScale,
                  boundsWidth,
                  seriesOptions,
                  yAxis,
                  chartNumberFormat: args.chartNumberFormat,
              }),
    });

    const filteredData = filterBarYDataLabels(data, [
        ...(args.otherLayers ?? []),
        {svgLabels: svgLabels, htmlLabels: []},
    ]);

    return {
        renderData: filteredData,
        svgLabels,
    };
}

function renderShapes({
    plot,
    labelsPlot,
    opacityGroups,
    renderData,
    seriesOptions,
    dispatcher,
    svgLabels,
}: RenderShapesArgs<[] | BarYShapesArgs, BarYPluginOptions>) {
    if (Array.isArray(renderData)) {
        return undefined;
    }
    const cleanup = renderBarY(
        {plot, labelsPlot, opacityGroups},
        renderData,
        seriesOptions,
        dispatcher,
    );
    renderStackLabels(labelsPlot, svgLabels);
    return cleanup;
}

export const barYPlugin = defineSeriesPlugin<{
    raw: BarYSeries;
    prepared: PreparedBarYSeries;
    shape: PreparedBarYData;
    options: BarYPluginOptions;
    tooltipChunk: BarYTooltipChunk;
    interaction: BarYInteractionItem;
    formatContext: BarYFormatContext;
    shapeGroup: BarYShapesArgs;
}>()({
    type: 'bar-y',
    series: {
        optionsDefaults: barYDefaults,
        validate: ({series, allSeries, seriesOptions, xAxis, yAxis, chartNumberFormat}) => {
            validateBarLabelPlacement(series.dataLabels);
            validateBarPadding(series.barPadding);
            validateBarMaxWidth(series.barMaxWidth);
            validateBarOpacity(series.opacity, 'opacity');
            validateBarOpacity(seriesOptions?.['bar-y']?.opacity, 'series.options.bar-y.opacity');
            series.data.forEach((point, index) => {
                validateBarOpacity(point.opacity, `data[${index}].opacity`);
            });
            validateStackLabelsOptions({
                series,
                allSeries,
                options: seriesOptions?.['bar-y']?.stackLabels,
                chartNumberFormat,
            });
            validateAxisPlotValues({series, xAxis, yAxis});
            validateXYSeries({series, xAxis, yAxis});
            validateStacking({series});
            validateBarGrouping({series, allSeries, getStackKey: getSeriesStackId});
            validatePercentStackingValues({series, valueKey: 'x', valueAxisType: xAxis?.type});
        },
        prepare: prepareBarYSeries,
    },
    axes: {
        x: {
            baseline: 0,
            getFixedDomain: getPercentStackDomain,
            getData: ({series}) => ({
                domainValues: getStackedDomainValues({
                    series,
                    categoryKey: 'y',
                    valueKey: 'x',
                    getData: (item) => getBarDomainData(item, 'y', 'x'),
                }),
            }),
        },
        y: {
            bandPadding: 0.5,
            getTicks: ({values, count}) =>
                values.length < 3
                    ? {values: values as readonly number[]}
                    : {count: Math.min(count ?? values.length, values.length)},
        },
    },
    measureBounds: measureBarYBounds,
    colorScale: {
        getValue: (d) => d.x,
    },
    layers: {
        getInactiveState: (options) => options['bar-y']?.states?.inactive,
        prepareData: prepareShapeData,
        render: renderShapes,
    },
    zoom: {
        types: ['y', 'xy'],
        defaultType: 'y',
        filterData: ({series, viewport}) =>
            filterPoints(series.data, viewport, {axes: series.stacking ? 'y' : 'xy'}),
    },
    interaction: {
        prepareNearestData,
        getTargetElements,
    },
    tooltip: {
        prepareData: getTooltipData,
        getValue: getTooltipXValue,
        header: {getValue: getTooltipYValue, axis: 'y', priority: 1},
        getValueFormatContext: (item) => {
            return {percentage: item.percentage, data: item.data};
        },
        rows: [
            {
                id: 'default',
                cells: [
                    {
                        id: 'color',
                        source: 'color',
                        formatValue: ({item, value}) => {
                            const {data, series} = item;
                            return getTooltipColorSymbol({
                                color: String(value),
                                opacity: data.opacity ?? series.opacity ?? 1,
                            });
                        },
                        width: '16px',
                    },
                    {id: 'name', source: 'name', align: 'start'},
                    {id: 'value', source: 'data.x', align: 'end'},
                ],
            },
        ],
    },
});
