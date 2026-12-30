import type {
    PrepareShapeDataArgs,
    PrepareShapeDataResult,
    RenderShapesArgs,
} from '~core/series/plugin';
import {defineSeriesPlugin} from '~core/series/seriesRegistry';
import {getTooltipColorSymbol, getTooltipScalarValue} from '~core/tooltip/utils';
import {isSeriesOfType} from '~core/utils/series-type-guards';

import {CHART_ERROR_CODE, ChartError} from '../../libs';

import {radarDefaults} from './defaults';
import {getTooltipData} from './get-tooltip-data';
import {getTargetElements, prepareNearestData} from './interaction';
import type {RadarInteractionItem} from './interaction-types';
import {prepareRadarData} from './prepare-data';
import {prepareRadarSeries} from './prepare-radar-series';
import type {PreparedRadarSeries} from './prepared-series';
import type {RadarSeries} from './public-types';
import {renderRadar} from './renderer';
import type {PreparedRadarData, RadarPluginOptions, RadarTooltipChunk} from './types';

async function prepareShapeData({
    resolveFont,
    series,
    boundsWidth,
    boundsHeight,
}: PrepareShapeDataArgs<PreparedRadarSeries, RadarPluginOptions>): Promise<
    PrepareShapeDataResult<PreparedRadarData[]>
> {
    const data = await prepareRadarData({
        resolveFont,
        series,
        boundsWidth,
        boundsHeight,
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
}: RenderShapesArgs<PreparedRadarData[], RadarPluginOptions>) {
    return renderRadar({plot, labelsPlot}, renderData, seriesOptions, dispatcher);
}

export const radarPlugin = defineSeriesPlugin<{
    raw: RadarSeries;
    prepared: PreparedRadarSeries;
    shape: PreparedRadarData;
    options: RadarPluginOptions;
    tooltipChunk: RadarTooltipChunk;
    interaction: RadarInteractionItem;
}>()({
    type: 'radar',
    series: {
        optionsDefaults: radarDefaults,
        validate: ({series, allSeries}) => {
            if (
                series.categories !== undefined &&
                (!Array.isArray(series.categories) ||
                    !series.categories.every(
                        (category) =>
                            typeof category === 'object' &&
                            category !== null &&
                            !Array.isArray(category) &&
                            typeof category.key === 'string',
                    ))
            ) {
                throw new ChartError({
                    code: CHART_ERROR_CODE.INVALID_DATA,
                    message:
                        'Radar series.categories must be an array of objects with a string key',
                });
            }

            if (
                !allSeries.some(
                    (item) =>
                        isSeriesOfType(item, 'radar') &&
                        Array.isArray(item.categories) &&
                        item.categories.length > 0,
                )
            ) {
                throw new ChartError({
                    code: CHART_ERROR_CODE.INVALID_DATA,
                    message:
                        'Radar categories must be specified as a nonempty array in series.categories',
                });
            }
        },
        prepare: ({series, seriesOptions, legend, colors}) =>
            prepareRadarSeries({series, seriesOptions, legend, colors}),
    },
    layers: {
        getClipMode: () => false,
        prepareData: prepareShapeData,
        render: renderShapes,
    },
    interaction: {
        prepareNearestData,
        getTargetElements,
    },
    tooltip: {
        prepareData: getTooltipData,
        getValue: getTooltipScalarValue,
        header: {
            getValue: ({item}: {item: Pick<RadarTooltipChunk, 'category'>}) =>
                item.category?.key ?? null,
            priority: 2,
            requiresFormat: true,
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
                    {id: 'value', source: 'data.value', align: 'end'},
                ],
            },
        ],
    },
});
