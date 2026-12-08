import {i18n} from '~core/i18n';
import type {
    PrepareShapeDataArgs,
    PrepareShapeDataResult,
    RenderShapesArgs,
    SeriesPlugin,
} from '~core/series/plugin';
import type {PreparedSeries, PreparedSeriesOptions} from '~core/series/types';
import {getTooltipColorSymbol, getTooltipScalarValue} from '~core/tooltip/utils';
import type {ChartSeries, ChartSeriesOptions} from '~core/types';

import {CHART_ERROR_CODE, ChartError} from '../../libs';

import {pieDefaults} from './defaults';
import {getTooltipData} from './get-tooltip-data';
import {getTargetElements, prepareNearestData} from './interaction';
import type {PieInteractionItem} from './interaction-types';
import {preparePieData} from './prepare-data';
import {preparePieSeries} from './prepare-pie-series';
import type {PreparedPieSeries} from './prepared-series';
import type {PieFormatContext, PieSeries} from './public-types';
import {renderPie} from './renderer';
import type {PieTooltipChunk, PreparedPieData} from './types';

import './styles.scss';

async function prepareShapeData({
    series,
    boundsWidth,
    boundsHeight,
}: PrepareShapeDataArgs<PreparedPieSeries, PreparedSeriesOptions, PreparedSeries>): Promise<
    PrepareShapeDataResult<PreparedPieData[]>
> {
    const data = await preparePieData({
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
    registerCompletion,
    signal,
}: RenderShapesArgs<PreparedPieData[], PreparedSeriesOptions>) {
    return renderPie(
        {plot, labelsPlot},
        renderData,
        seriesOptions,
        dispatcher,
        registerCompletion,
        signal,
    );
}

export const piePlugin = {
    type: 'pie',
    series: {
        optionsDefaults: pieDefaults,
        validate: ({series}) => {
            series.data.forEach(({value}) => {
                if (typeof value !== 'number' && value !== null) {
                    throw new ChartError({
                        code: CHART_ERROR_CODE.INVALID_DATA,
                        message: i18n('error', 'label_invalid-pie-data-value'),
                    });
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
} satisfies SeriesPlugin<{
    raw: PieSeries;
    prepared: PreparedPieSeries;
    shape: PreparedPieData;
    options: ChartSeriesOptions;
    tooltipChunk: PieTooltipChunk;
    interaction: PieInteractionItem;
    formatContext: PieFormatContext;
    allRaw: ChartSeries;
    allPrepared: PreparedSeries;
}>;
