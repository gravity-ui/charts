import {chartDataError} from '~core/i18n/errors';
import type {
    PrepareShapeDataArgs,
    PrepareShapeDataResult,
    RenderShapesArgs,
} from '~core/series/plugin';
import {defineSeriesPlugin} from '~core/series/seriesRegistry';
import {getTooltipColorSymbol, getTooltipScalarValue} from '~core/tooltip/utils';

import {CHART_ERROR_CODE} from '../../libs';

import {pieDefaults} from './defaults';
import {getTooltipData} from './get-tooltip-data';
import {getTargetElements, prepareNearestData} from './interaction';
import type {PieInteractionItem} from './interaction-types';
import {preparePieData} from './prepare-data';
import {preparePieSeries} from './prepare-pie-series';
import type {PreparedPieSeries} from './prepared-series';
import type {PieFormatContext, PieSeries} from './public-types';
import {renderPie} from './renderer';
import type {PiePluginOptions, PieTooltipChunk, PreparedPieData} from './types';

import './styles.scss';

async function prepareShapeData({
    resolveFont,
    series,
    boundsWidth,
    boundsHeight,
}: PrepareShapeDataArgs<PreparedPieSeries, PiePluginOptions>): Promise<
    PrepareShapeDataResult<PreparedPieData[]>
> {
    const data = await preparePieData({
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
    opacityGroups,
    renderData,
    seriesOptions,
    dispatcher,
    registerCompletion,
    signal,
}: RenderShapesArgs<PreparedPieData[], PiePluginOptions>) {
    return renderPie(
        {plot, labelsPlot, opacityGroups},
        renderData,
        seriesOptions,
        dispatcher,
        registerCompletion,
        signal,
    );
}

export const piePlugin = defineSeriesPlugin<{
    raw: PieSeries;
    prepared: PreparedPieSeries;
    shape: PreparedPieData;
    options: PiePluginOptions;
    tooltipChunk: PieTooltipChunk;
    interaction: PieInteractionItem;
    formatContext: PieFormatContext;
}>()({
    type: 'pie',
    series: {
        optionsDefaults: pieDefaults,
        validate: ({series}) => {
            series.data.forEach(({value}) => {
                if (typeof value !== 'number' && value !== null) {
                    throw chartDataError(
                        CHART_ERROR_CODE.INVALID_DATA,
                        'label_invalid-pie-data-value',
                    );
                }
            });
        },
        prepare: ({series, seriesOptions, legend, colors}) =>
            preparePieSeries({series, seriesOptions, legend, colors}),
    },
    colorScale: {
        getValue: (d) => d.value,
    },
    layers: {
        getInactiveState: (options) => options.pie?.states?.inactive,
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
        getValueFormatContext: (item) => {
            return {
                percentage: item.percentage,
                name: item.data.name,
                data: item.data,
            };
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
