import {DEFAULT_AXIS_TYPE} from '~core/constants';
import type {
    PrepareShapeDataArgs,
    PrepareShapeDataResult,
    RenderShapesArgs,
} from '~core/series/plugin';
import {defineSeriesPlugin} from '~core/series/seriesRegistry';
import {getTooltipColorSymbol, getTooltipXValue, getTooltipYValue} from '~core/tooltip/utils';
import {calculateNumericProperty} from '~core/utils';
import {getFormattedValue, resolveValueFormatLang} from '~core/utils/format';
import {validateAxisPlotValues, validateXYSeries} from '~core/validation/helpers';

import {CHART_ERROR_CODE, ChartError} from '../../libs';
import type {TooltipDataChunk} from '../../types';
import {measureAutoBounds} from '../marker-axis-padding';

import {getScatterAxisPadding} from './axis-padding';
import {scatterDefaults} from './defaults';
import {getTooltipData} from './get-tooltip-data';
import {getTargetElements, prepareNearestData} from './interaction';
import type {ScatterInteractionItem} from './interaction-types';
import {prepareScatterData} from './prepare-data';
import {prepareScatterSeries} from './prepare-scatter-series';
import type {PreparedScatterSeries} from './prepared-series';
import type {ScatterClusterData, ScatterSeries} from './public-types';
import {renderScatter} from './renderer';
import type {
    PreparedScatterData,
    PreparedScatterShapeData,
    ScatterPluginOptions,
    ScatterTooltipChunk,
} from './types';

async function prepareShapeData(
    args: PrepareShapeDataArgs<PreparedScatterSeries, ScatterPluginOptions>,
): Promise<PrepareShapeDataResult<[] | PreparedScatterShapeData>> {
    const {
        series,
        xAxis,
        xScale,
        yAxis,
        yScale,
        split,
        boundsWidth,
        boundsHeight,
        isOutsideBounds,
        isRangeSlider,
    } = args;

    if (!xAxis || !xScale || !yScale?.length || !split) {
        return {renderData: []};
    }

    const data = await prepareScatterData({
        series,
        seriesOptions: args.seriesOptions,
        xAxis,
        xScale,
        yAxis: yAxis ?? [],
        yScale,
        split,
        boundsWidth,
        boundsHeight,
        isOutsideBounds: isOutsideBounds ?? (() => false),
        isRangeSlider,
        chartNumberFormat: args.chartNumberFormat,
    });

    return {
        renderData: data,
    };
}

function renderShapes({
    plot,
    labelsPlot,
    renderData,
    seriesOptions,
    dispatcher,
}: RenderShapesArgs<[] | PreparedScatterShapeData, ScatterPluginOptions>) {
    if (Array.isArray(renderData)) return undefined;
    return renderScatter({plot, labelsPlot}, renderData, seriesOptions, dispatcher);
}

export const scatterPlugin = defineSeriesPlugin<{
    raw: ScatterSeries;
    prepared: PreparedScatterSeries;
    shape: PreparedScatterData;
    options: ScatterPluginOptions;
    tooltipChunk: ScatterTooltipChunk;
    interaction: ScatterInteractionItem;
    shapeGroup: PreparedScatterShapeData;
}>()({
    type: 'scatter',
    series: {
        optionsDefaults: scatterDefaults,
        validate: ({series, xAxis, yAxis}) => {
            validateAxisPlotValues({series, xAxis, yAxis});
            validateXYSeries({series, xAxis, yAxis});
            if (!series.cluster?.enabled) {
                return;
            }

            const xType = xAxis?.type ?? DEFAULT_AXIS_TYPE;
            const yType = yAxis?.[series.yAxis ?? 0]?.type ?? DEFAULT_AXIS_TYPE;
            if ((xType !== 'linear' && xType !== 'datetime') || yType !== 'linear') {
                throw new ChartError({
                    code: CHART_ERROR_CODE.INVALID_DATA,
                    message: 'Scatter clustering supports linear X/Y and datetime X with linear Y',
                });
            }

            const {layoutAlgorithm, overlapMode, minimumClusterSize, marker} = series.cluster;
            if (layoutAlgorithm?.type !== undefined && layoutAlgorithm.type !== 'grid') {
                throw new ChartError({
                    code: CHART_ERROR_CODE.INVALID_DATA,
                    message: 'Scatter clustering supports only the grid layout algorithm',
                });
            }
            const size = calculateNumericProperty({
                value: layoutAlgorithm?.gridSize ?? 50,
                base: 100,
            });
            if (!Number.isFinite(size) || !size || size <= 0) {
                throw new ChartError({
                    code: CHART_ERROR_CODE.INVALID_DATA,
                    message:
                        'Scatter cluster gridSize must be a positive pixel or percentage value',
                });
            }
            if (overlapMode !== undefined && overlapMode !== 'allow' && overlapMode !== 'shift') {
                throw new ChartError({
                    code: CHART_ERROR_CODE.INVALID_DATA,
                    message: 'Scatter cluster overlapMode must be allow or shift',
                });
            }
            if (
                minimumClusterSize !== undefined &&
                (!Number.isInteger(minimumClusterSize) || minimumClusterSize < 2)
            ) {
                throw new ChartError({
                    code: CHART_ERROR_CODE.INVALID_DATA,
                    message: 'Scatter cluster minimumClusterSize must be an integer of at least 2',
                });
            }
            if (
                (marker?.radius !== undefined &&
                    (!Number.isFinite(marker.radius) || marker.radius <= 0)) ||
                (marker?.borderWidth !== undefined &&
                    (!Number.isFinite(marker.borderWidth) || marker.borderWidth < 0))
            ) {
                throw new ChartError({
                    code: CHART_ERROR_CODE.INVALID_DATA,
                    message:
                        'Scatter cluster marker radius must be positive and borderWidth nonnegative',
                });
            }
        },
        prepare: prepareScatterSeries,
    },
    axes: {
        x: {singleValueDomain: 'center'},
        y: {singleValueDomain: 'center'},
    },
    measureBounds: (args) => measureAutoBounds(args, getScatterAxisPadding),
    colorScale: {
        getValue: (d) => d.y,
    },
    layers: {
        getClipMode: ({isRangeSlider}) => (isRangeSlider ? 'bounds' : false),
        prepareData: prepareShapeData,
        render: renderShapes,
    },
    zoom: {types: ['x', 'xy', 'y'], defaultType: 'xy'},
    interaction: {
        prepareNearestData,
        getTargetElements,
    },
    tooltip: {
        prepareData: getTooltipData,
        getValue: (args) => {
            const data = args.item.data as ScatterClusterData;
            return data.cluster?.size ?? getTooltipYValue(args);
        },
        header: {getValue: getTooltipXValue, axis: 'x'},
        rows: (item: TooltipDataChunk) => {
            const cluster = (item.data as ScatterClusterData).cluster;
            return [
                {
                    id: 'default',
                    cells: [
                        {
                            id: 'color',
                            source: 'color',
                            format: {
                                type: 'custom',
                                formatter: ({value}) =>
                                    getTooltipColorSymbol({color: String(value)}),
                            },
                            width: '16px',
                        },
                        {id: 'name', source: 'name', align: 'start'},
                        cluster
                            ? {
                                  id: 'value',
                                  source: 'data.cluster.size',
                                  align: 'end',
                                  formatValue: ({value, chartNumberFormat}) =>
                                      getFormattedValue({
                                          value: value as number,
                                          format: resolveValueFormatLang(
                                              {type: 'number', precision: 0},
                                              chartNumberFormat,
                                          ),
                                      }),
                              }
                            : {id: 'value', source: 'data.y', align: 'end'},
                    ],
                },
            ];
        },
    },
});
