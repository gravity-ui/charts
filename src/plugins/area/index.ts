import {chartDataError} from '~core/i18n/errors';
import type {
    PrepareShapeDataArgs,
    PrepareShapeDataResult,
    RenderShapesArgs,
} from '~core/series/plugin';
import {defineSeriesPlugin} from '~core/series/seriesRegistry';
import {getTooltipColorSymbol, getTooltipXValue, getTooltipYValue} from '~core/tooltip/utils';
import {filterLayerLabels} from '~core/utils';
import {createGradientGeometryPreparer, getGradientGeometry} from '~core/utils/gradient-geometry';
import type {GetTooltipDataArgs} from '~core/utils/tooltip-helpers';
import {
    validateAxisPlotValues,
    validatePercentStackingValues,
    validateSeriesColor,
    validateStacking,
    validateXYSeries,
} from '~core/validation/helpers';

import {CHART_ERROR_CODE} from '../../libs';
import {measureAutoBounds} from '../marker-axis-padding';
import {validateOpacity} from '../opacity';
import {prepareStackLabels, renderStackLabels} from '../stack-labels';
import {validateStackLabelsOptions} from '../stack-labels-options';
import {getPercentStackDomain} from '../stacked-axis';

import {getAreaAxisPadding} from './axis-padding';
import {areaDefaults} from './defaults';
import {getAreaAxisData} from './domain';
import {getTooltipData} from './get-tooltip-data';
import {getTargetElements, prepareNearestData} from './interaction';
import type {AreaInteractionItem} from './interaction-types';
import {prepareAreaSeries} from './prepare-area-series';
import {prepareAreaData, projectAreaData} from './prepare-data';
import type {PreparedAreaSeries} from './prepared-series';
import {getAreaProjectionArgs} from './projection';
import type {AreaFormatContext, AreaSeries} from './public-types';
import {renderArea} from './renderer';
import {getAreaStackLabelAnchors} from './stack-labels';
import type {AreaPluginOptions, AreaTooltipChunk, PreparedAreaData} from './types';
import {validateAreaInterpolation} from './validation';
import {filterAreaData} from './zoom';

export const areaPlugin = defineSeriesPlugin<{
    raw: AreaSeries;
    prepared: PreparedAreaSeries;
    shape: PreparedAreaData;
    options: AreaPluginOptions;
    tooltipChunk: AreaTooltipChunk;
    interaction: AreaInteractionItem;
    formatContext: AreaFormatContext;
}>()({
    type: 'area',
    series: {
        optionsDefaults: areaDefaults,
        validate: ({series, allSeries, seriesOptions, xAxis, yAxis, chartNumberFormat}) => {
            validateAreaInterpolation(series, allSeries);
            validateOpacity(seriesOptions?.area?.opacity, 'series.options.area.opacity');
            validateStackLabelsOptions({
                series,
                allSeries,
                options: seriesOptions?.area?.stackLabels,
                chartNumberFormat,
            });
            validateAxisPlotValues({series, xAxis, yAxis});
            validateSeriesColor({color: series.color, seriesName: series.name});
            validateSeriesColor({color: series.fillColor, seriesName: series.name});
            validateXYSeries({series, xAxis, yAxis});
            validateStacking({series});
            validatePercentStackingValues({
                series,
                valueKey: 'y',
                valueAxisType: yAxis?.[series.yAxis ?? 0]?.type,
            });

            const isStacking = ['normal', 'percent'].includes(series.stacking as string);
            if (isStacking && series.nullMode === 'connect') {
                throw chartDataError(
                    CHART_ERROR_CODE.INVALID_DATA,
                    'label_stacking-area-connect-null-mode',
                );
            }
        },
        prepare: prepareAreaSeries,
    },
    axes: {
        x: {singleValueDomain: 'center'},
        y: {
            baseline: 0,
            singleValueDomain: 'center',
            getFixedDomain: getPercentStackDomain,
            getData: getAreaAxisData,
        },
    },
    measureBounds: (args) => measureAutoBounds(args, getAreaAxisPadding),
    colorScale: {
        getValue: (d) => d.y,
    },
    layers: {
        getInactiveState: (options) => options.area?.states?.inactive,
        prepareData: async function (
            args: PrepareShapeDataArgs<PreparedAreaSeries, AreaPluginOptions>,
        ): Promise<PrepareShapeDataResult<PreparedAreaData[]>> {
            const {
                series,
                seriesOptions,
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

            const data = await prepareAreaData(
                getAreaProjectionArgs({
                    resolveFont: args.resolveFont,
                    series,
                    seriesOptions,
                    xAxis,
                    xScale,
                    yAxis: yAxis ?? [],
                    yScale,
                    split,
                    isOutsideBounds: isOutsideBounds ?? (() => false),
                    isRangeSlider,
                    boundsWidth: args.boundsWidth,
                }),
            );

            const svgLabels = await prepareStackLabels({
                ...args,
                anchors: isRangeSlider ? [] : getAreaStackLabelAnchors(data, args),
                otherLayers,
            });
            const filteredData = filterLayerLabels(data, [
                ...otherLayers,
                {svgLabels: svgLabels, htmlLabels: []},
            ]);
            return {
                renderData: filteredData,
                svgLabels,
                gradientGeometry: getGradientGeometry(filteredData),
            };
        },
        prepareGradientGeometry: createGradientGeometryPreparer<
            PreparedAreaSeries,
            AreaPluginOptions
        >((args) => projectAreaData(getAreaProjectionArgs(args)), {
            includeSolidSeries: true,
        }),
        render: function ({
            plot,
            labelsPlot,
            opacityGroups,
            renderData,
            seriesOptions,
            dispatcher,
            svgLabels,
        }: RenderShapesArgs<PreparedAreaData[], AreaPluginOptions>) {
            const allowOverlap = renderData.some((d) => d.series.dataLabels.allowOverlap);
            const cleanup = renderArea(
                {plot, labelsPlot, opacityGroups},
                renderData,
                seriesOptions,
                allowOverlap,
                dispatcher,
            );
            renderStackLabels(labelsPlot, svgLabels);
            return cleanup;
        },
    },
    zoom: {
        types: ['x', 'xy', 'y'],
        defaultType: 'x',
        filterData: filterAreaData,
    },
    interaction: {
        prepareNearestData,
        getTargetElements,
    },
    tooltip: {
        prepareData(args: GetTooltipDataArgs<PreparedAreaData>) {
            const {data, measureDistance} = args;
            return getTooltipData({
                ...args,
                measureDistance:
                    measureDistance ||
                    (data.length > 1 &&
                        data.some(({series, geometry}) => series.stacking && geometry)),
            });
        },
        getValue: getTooltipYValue,
        header: {getValue: getTooltipXValue, axis: 'x'},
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
                        format: {
                            type: 'custom',
                            formatter: ({value}) => getTooltipColorSymbol({color: String(value)}),
                        },
                        width: '16px',
                    },
                    {id: 'name', source: 'name', align: 'start'},
                    {id: 'value', source: 'data.y', align: 'end'},
                ],
            },
        ],
    },
});
