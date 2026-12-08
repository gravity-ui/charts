import type {
    PrepareShapeDataArgs,
    PrepareShapeDataResult,
    RenderShapesArgs,
    SeriesPlugin,
} from '~core/series/plugin';
import type {PreparedSeries, PreparedSeriesOptions} from '~core/series/types';
import {getTooltipColorSymbol, getTooltipScalarValue} from '~core/tooltip/utils';
import type {ChartSeries, ChartSeriesOptions} from '~core/types';

import {funnelDefaults} from './defaults';
import {getTooltipData} from './get-tooltip-data';
import {getTargetElements, prepareNearestData} from './interaction';
import type {FunnelInteractionItem} from './interaction-types';
import {prepareFunnelData} from './prepare-data';
import {prepareFunnelSeries} from './prepare-funnel-series';
import type {PreparedFunnelSeries} from './prepared-series';
import type {FunnelSeries} from './public-types';
import {renderFunnel} from './renderer';
import type {FunnelTooltipChunk, PreparedFunnelData} from './types';

async function prepareShapeData({
    series,
    boundsWidth,
    boundsHeight,
}: PrepareShapeDataArgs<PreparedFunnelSeries, PreparedSeriesOptions, PreparedSeries>): Promise<
    PrepareShapeDataResult<PreparedFunnelData[]>
> {
    const data = await prepareFunnelData({
        series,
        boundsWidth,
        boundsHeight,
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
}: RenderShapesArgs<PreparedFunnelData[], PreparedSeriesOptions>) {
    return renderFunnel({plot, labelsPlot}, renderData[0], seriesOptions, dispatcher);
}

export const funnelPlugin = {
    type: 'funnel',
    series: {
        optionsDefaults: funnelDefaults,
        prepare: ({series, seriesOptions, legend, colors}) =>
            prepareFunnelSeries({series, seriesOptions, legend, colors}),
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
    raw: FunnelSeries;
    prepared: PreparedFunnelSeries;
    shape: PreparedFunnelData;
    options: ChartSeriesOptions;
    tooltipChunk: FunnelTooltipChunk;
    interaction: FunnelInteractionItem;
    allRaw: ChartSeries;
    allPrepared: PreparedSeries;
}>;
