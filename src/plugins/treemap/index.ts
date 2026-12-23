import {chartDataError} from '~core/i18n/errors';
import type {
    PrepareShapeDataArgs,
    PrepareShapeDataResult,
    RenderShapesArgs,
} from '~core/series/plugin';
import {defineSeriesPlugin} from '~core/series/seriesRegistry';
import {getTooltipColorSymbol, getTooltipScalarValue} from '~core/tooltip/utils';

import {CHART_ERROR_CODE, ChartError} from '../../libs';
import {validateOpacity} from '../opacity';

import {treemapDefaults} from './defaults';
import {getTooltipData} from './get-tooltip-data';
import {getTargetElements, prepareNearestData} from './interaction';
import type {TreemapInteractionItem} from './interaction-types';
import {prepareTreemapData} from './prepare-data';
import {prepareTreemap} from './prepare-treemap-series';
import type {PreparedTreemapSeries} from './prepared-series';
import type {TreemapSeries} from './public-types';
import {renderTreemap} from './renderer';
import type {PreparedTreemapData, TreemapPluginOptions, TreemapTooltipChunk} from './types';

async function prepareShapeData({
    resolveFont,
    series,
    boundsWidth,
    boundsHeight,
}: PrepareShapeDataArgs<PreparedTreemapSeries, TreemapPluginOptions>): Promise<
    PrepareShapeDataResult<PreparedTreemapData[]>
> {
    const data = await prepareTreemapData({
        resolveFont,
        series: series[0],
        width: boundsWidth,
        height: boundsHeight,
    });
    return {
        renderData: [data],
    };
}

function renderShapes({
    plot,
    labelsPlot,
    opacityGroups,
    renderData,
    seriesOptions,
    dispatcher,
}: RenderShapesArgs<PreparedTreemapData[], TreemapPluginOptions>) {
    return renderTreemap(
        {plot, labelsPlot, opacityGroups},
        renderData[0],
        seriesOptions,
        dispatcher,
    );
}

function validateTreemapData(series: TreemapSeries) {
    const parentIds: Record<string, boolean> = {};
    series.data.forEach((d) => {
        if (d.parentId && !parentIds[d.parentId]) {
            parentIds[d.parentId] = true;
        }
    });
    series.data.forEach((d) => {
        validateOpacity(d.opacity, 'data.opacity');

        let idOrName = d.id;
        if (!idOrName) {
            idOrName = Array.isArray(d.name) ? d.name.join() : d.name;
        }

        if (parentIds[idOrName] && typeof d.value === 'number') {
            throw chartDataError(
                CHART_ERROR_CODE.INVALID_DATA,
                'label_invalid-treemap-redundant-value',
                {
                    id: d.id,
                    name: d.name,
                },
            );
        }

        if (!parentIds[idOrName] && typeof d.value !== 'number') {
            throw chartDataError(
                CHART_ERROR_CODE.INVALID_DATA,
                'label_invalid-treemap-missing-value',
                {
                    id: d.id,
                    name: d.name,
                },
            );
        }
    });
}

export const treemapPlugin = defineSeriesPlugin<{
    raw: TreemapSeries;
    prepared: PreparedTreemapSeries;
    shape: PreparedTreemapData;
    options: TreemapPluginOptions;
    tooltipChunk: TreemapTooltipChunk;
    interaction: TreemapInteractionItem;
}>()({
    type: 'treemap',
    series: {
        optionsDefaults: treemapDefaults,
        validate: ({series, allSeries}) => {
            const treemapCount = allSeries.filter((s) => s.type === 'treemap').length;
            if (treemapCount > 1) {
                throw new ChartError({
                    code: CHART_ERROR_CODE.INVALID_DATA,
                    message:
                        'It looks like you are trying to define more than one "treemap" series.',
                });
            }

            validateTreemapData(series);
        },
        prepare: ({series, seriesOptions, legend, colorScale}) =>
            prepareTreemap({series, seriesOptions, legend, colorScale}),
    },
    layers: {
        getInactiveState: (options) => options.treemap?.states?.inactive,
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
