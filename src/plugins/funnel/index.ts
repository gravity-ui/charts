import type {
    PrepareShapeDataArgs,
    PrepareShapeDataResult,
    RenderShapesArgs,
} from '~core/series/plugin';
import {defineSeriesPlugin} from '~core/series/seriesRegistry';
import {getTooltipColorSymbol, getTooltipScalarValue} from '~core/tooltip/utils';
import {validateBoolean} from '~core/validation/helpers';

import {funnelDefaults} from './defaults';
import {getTooltipData} from './get-tooltip-data';
import {getTargetElements, prepareNearestData} from './interaction';
import type {FunnelInteractionItem} from './interaction-types';
import {prepareFunnelData} from './prepare-data';
import {prepareFunnelSeries} from './prepare-funnel-series';
import type {PreparedFunnelSeries} from './prepared-series';
import type {FunnelSeries} from './public-types';
import {renderFunnel} from './renderer';
import type {FunnelPluginOptions, FunnelTooltipChunk, PreparedFunnelData} from './types';

async function prepareShapeData({
    resolveFont,
    series,
    boundsWidth,
    boundsHeight,
}: PrepareShapeDataArgs<PreparedFunnelSeries, FunnelPluginOptions>): Promise<
    PrepareShapeDataResult<PreparedFunnelData[]>
> {
    const data = await prepareFunnelData({
        resolveFont,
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
}: RenderShapesArgs<PreparedFunnelData[], FunnelPluginOptions>) {
    return renderFunnel({plot, labelsPlot}, renderData[0], seriesOptions, dispatcher);
}

export const funnelPlugin = defineSeriesPlugin<{
    raw: FunnelSeries;
    prepared: PreparedFunnelSeries;
    shape: PreparedFunnelData;
    options: FunnelPluginOptions;
    tooltipChunk: FunnelTooltipChunk;
    interaction: FunnelInteractionItem;
}>()({
    type: 'funnel',
    series: {
        optionsDefaults: funnelDefaults,
        validate: ({series}) => {
            series.data.forEach((point, index) => {
                validateBoolean(point.visible, `funnel.data[${index}].visible`);
            });
        },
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
});
