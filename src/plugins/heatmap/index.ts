import type {
    PrepareShapeDataArgs,
    PrepareShapeDataResult,
    RenderShapesArgs,
} from '~core/series/plugin';
import {defineSeriesPlugin} from '~core/series/seriesRegistry';
import {getTooltipColorSymbol, getTooltipScalarValue} from '~core/tooltip/utils';

import {heatmapDefaults} from './defaults';
import {getTooltipData} from './get-tooltip-data';
import {getTargetElements, prepareNearestData} from './interaction';
import type {HeatmapInteractionItem} from './interaction-types';
import {prepareHeatmapData} from './prepare-data';
import {prepareHeatmapSeries} from './prepare-heatmap-series';
import type {PreparedHeatmapSeries} from './prepared-series';
import type {HeatmapSeries} from './public-types';
import {renderHeatmap} from './renderer';
import type {HeatmapPluginOptions, HeatmapTooltipChunk, PreparedHeatmapData} from './types';

async function prepareShapeData(
    args: PrepareShapeDataArgs<PreparedHeatmapSeries, HeatmapPluginOptions>,
): Promise<PrepareShapeDataResult<PreparedHeatmapData[]>> {
    const {series, xAxis, xScale, yAxis, yScale, chartNumberFormat} = args;

    if (!xAxis || !xScale || !yScale?.[0]) {
        return {renderData: []};
    }

    const data = await prepareHeatmapData({
        series: series[0],
        xAxis,
        xScale,
        yAxis: yAxis![0],
        yScale: yScale[0]!,
        chartNumberFormat,
    });

    return {
        renderData: [data],
    };
}

function renderShapes({
    plot,
    labelsPlot,
    renderData,
    seriesOptions,
    dispatcher,
}: RenderShapesArgs<PreparedHeatmapData[], HeatmapPluginOptions>) {
    return renderHeatmap({plot, labelsPlot}, renderData[0], seriesOptions, dispatcher);
}

export const heatmapPlugin = defineSeriesPlugin<{
    raw: HeatmapSeries;
    prepared: PreparedHeatmapSeries;
    shape: PreparedHeatmapData;
    options: HeatmapPluginOptions;
    tooltipChunk: HeatmapTooltipChunk;
    interaction: HeatmapInteractionItem;
}>()({
    type: 'heatmap',
    series: {
        optionsDefaults: heatmapDefaults,
        prepare: ({series, seriesOptions, legend, colorScale}) =>
            prepareHeatmapSeries({series, seriesOptions, legend, colorScale}),
    },
    axes: {
        x: {bandPadding: 0.5, grid: 'hidden', padding: {max: 0}},
        y: {bandPadding: 0.5, grid: 'hidden', padding: {max: 0}},
    },
    colorScale: {
        getValue: (d) => d.value,
    },
    layers: {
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
