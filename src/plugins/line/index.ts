import type {
    PrepareShapeDataArgs,
    PrepareShapeDataResult,
    RenderShapesArgs,
} from '~core/series/plugin';
import {defineSeriesPlugin} from '~core/series/seriesRegistry';
import {getTooltipLineSymbol, getTooltipXValue, getTooltipYValue} from '~core/tooltip/utils';
import {filterLayerLabels} from '~core/utils';
import {createGradientGeometryPreparer, getGradientGeometry} from '~core/utils/gradient-geometry';
import {
    validateAxisPlotValues,
    validateSeriesColor,
    validateXYSeries,
} from '~core/validation/helpers';

import {getCurveFactory} from '../interpolation';
import {validateInterpolation} from '../interpolation/validation';
import {measureAutoBounds} from '../marker-axis-padding';

import {getLineAxisPadding} from './axis-padding';
import {lineDefaults} from './defaults';
import {getTooltipData} from './get-tooltip-data';
import {getTargetElements, prepareNearestData} from './interaction';
import type {LineInteractionItem} from './interaction-types';
import {prepareLineData, projectLineData} from './prepare-data';
import {prepareLineSeries} from './prepare-line-series';
import type {PreparedLineSeries} from './prepared-series';
import type {LineSeries, TooltipDataChunkLine} from './public-types';
import {renderLine} from './renderer';
import type {LinePluginOptions, LineTooltipChunk, PreparedLineData} from './types';
import {validateLabelAnchor} from './validation';
import {filterLineData, getLineAxisData} from './zoom';

async function prepareShapeData(
    args: PrepareShapeDataArgs<PreparedLineSeries, LinePluginOptions>,
): Promise<PrepareShapeDataResult<PreparedLineData[]>> {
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
        otherLayers,
        allSeries,
    } = args;

    if (!xAxis || !xScale || !yScale?.length || !split) {
        return {renderData: []};
    }

    const data = await prepareLineData({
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
        otherLayers,
        allSeries,
        getCurveFactory,
    });

    const filteredData = filterLayerLabels(data, otherLayers ?? []);
    return {
        renderData: filteredData,
        gradientGeometry: getGradientGeometry(filteredData),
    };
}

function renderShapes({
    plot,
    labelsPlot,
    opacityGroups,
    renderData,
    seriesOptions,
    dispatcher,
}: RenderShapesArgs<PreparedLineData[], LinePluginOptions>) {
    return renderLine(
        {plot, labelsPlot, opacityGroups, getCurveFactory},
        renderData,
        seriesOptions,
        dispatcher,
    );
}

export const linePlugin = defineSeriesPlugin<{
    raw: LineSeries;
    prepared: PreparedLineSeries;
    shape: PreparedLineData;
    options: LinePluginOptions;
    tooltipChunk: LineTooltipChunk;
    interaction: LineInteractionItem;
}>()({
    type: 'line',
    series: {
        optionsDefaults: lineDefaults,
        validate: ({series, xAxis, yAxis}) => {
            validateAxisPlotValues({series, xAxis, yAxis});
            validateInterpolation({series});
            validateLabelAnchor({series});
            validateSeriesColor({color: series.color, seriesName: series.name});
            validateXYSeries({series, xAxis, yAxis});
        },
        prepare: prepareLineSeries,
    },
    axes: {
        x: {singleValueDomain: 'center'},
        y: {singleValueDomain: 'center', getData: getLineAxisData},
    },
    measureBounds: (args) => measureAutoBounds(args, getLineAxisPadding),
    colorScale: {
        getValue: (d) => d.y,
    },
    layers: {
        getInactiveState: (options) => options.line?.states?.inactive,
        getKey: ({seriesKey}) => seriesKey,
        getClipMode: ({isRangeSlider, yAxis, zoomState}) => {
            if (isRangeSlider) {
                return 'bounds';
            }
            const hasMinOrMax = yAxis.some(
                (axis) => typeof axis?.min === 'number' || typeof axis?.max === 'number',
            );
            const hasZoom = zoomState && Object.keys(zoomState).length > 0;
            return hasZoom || hasMinOrMax ? 'bounds' : 'horizontal';
        },
        prepareData: prepareShapeData,
        prepareGradientGeometry: createGradientGeometryPreparer<
            PreparedLineSeries,
            LinePluginOptions
        >(projectLineData),
        render: renderShapes,
    },
    zoom: {
        types: ['x', 'xy', 'y'],
        defaultType: 'x',
        filterData: filterLineData,
    },
    interaction: {
        prepareNearestData,
        getTargetElements,
    },
    tooltip: {
        prepareData: getTooltipData,
        getValue: getTooltipYValue,
        header: {getValue: getTooltipXValue, axis: 'x'},
        // The line symbol needs the series stroke options, which a `format` formatter cannot
        // reach on its own — so the rows are built per chunk and close over them. `source` stays
        // a plain value lookup, which is what a custom `rowRenderer` receives as `color`.
        rows: (chunk) => {
            const series: TooltipDataChunkLine['series'] &
                Pick<LineSeries, 'dashStyle' | 'lineWidth'> = chunk.series;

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
                                    getTooltipLineSymbol({
                                        color: String(value),
                                        dashStyle: series.dashStyle,
                                        lineWidth: series.lineWidth,
                                    }),
                            },
                            width: '16px',
                        },
                        {id: 'name', source: 'name', align: 'start'},
                        {id: 'value', source: 'data.y', align: 'end'},
                    ],
                },
            ];
        },
    },
});
