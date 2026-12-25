import {isValueInAxisRange} from '~core/series/domain-points';
import type {
    PrepareShapeDataArgs,
    PrepareShapeDataResult,
    RenderShapesArgs,
} from '~core/series/plugin';
import {defineSeriesPlugin} from '~core/series/seriesRegistry';
import {getTooltipColorSymbol, getTooltipYValue} from '~core/tooltip/utils';
import {getFormattedValue} from '~core/utils/format';
import {validateBoolean, validateString} from '~core/validation/helpers';
import {filterPoints} from '~core/zoom/filter-data';

import type {ValueFormat} from '../../types';
import {validateBarMaxWidth, validateBarPadding} from '../bar-sizing';

import {xRangeDefaults} from './defaults';
import {getTooltipData} from './get-tooltip-data';
import {getTargetElements, prepareNearestData} from './interaction';
import type {XRangeInteractionItem} from './interaction-types';
import {getXRangeYValues} from './layout';
import {prepareXRangeData} from './prepare-data';
import {prepareXRangeSeries} from './prepare-x-range-series';
import type {PreparedXRangeSeries} from './prepared-series';
import type {XRangeSeries, XRangeSeriesData} from './public-types';
import {renderXRange} from './renderer';
import type {PreparedXRangeData, XRangePluginOptions, XRangeTooltipChunk} from './types';

async function prepareShapeData(
    args: PrepareShapeDataArgs<PreparedXRangeSeries, XRangePluginOptions>,
): Promise<PrepareShapeDataResult<PreparedXRangeData[]>> {
    const {series, xAxis, xScale, yAxis, yScale, boundsWidth, isRangeSlider} = args;

    if (!xAxis || !xScale || !yScale?.length) {
        return {renderData: []};
    }

    const data = await prepareXRangeData({
        resolveFont: args.resolveFont,
        series,
        options: args.seriesOptions['x-range'],
        xAxis,
        xScale,
        yAxis: yAxis ?? [],
        yScale,
        boundsWidth,
        isRangeSlider,
    });

    return {
        renderData: data,
    };
}

function renderShapes({
    renderData,
    seriesOptions,
    dispatcher,
    ...elements
}: RenderShapesArgs<PreparedXRangeData[], XRangePluginOptions>) {
    return renderXRange(elements, renderData, seriesOptions, dispatcher);
}

function getXRangeWidth(data: XRangeSeriesData) {
    return Math.abs(Number(data.x1) - Number(data.x0));
}

function formatXRange(data: XRangeSeriesData, format: ValueFormat | undefined) {
    const x0 = getFormattedValue({value: data.x0, format}) ?? data.x0;
    const x1 = getFormattedValue({value: data.x1, format}) ?? data.x1;
    return `${x0} — ${x1}`;
}

// The format the value cell `source` gives the range in.
function getSourceValueFormat(series: XRangeSeries | PreparedXRangeSeries) {
    // Unprepared series of the public `ChartTooltipContent` have no inferred format.
    const defaultFormat =
        'defaultTooltipValueFormat' in series ? series.defaultTooltipValueFormat : undefined;
    return series.tooltip?.valueFormat ?? defaultFormat;
}

export const xRangePlugin = defineSeriesPlugin<{
    raw: XRangeSeries;
    prepared: PreparedXRangeSeries;
    shape: PreparedXRangeData;
    options: XRangePluginOptions;
    tooltipChunk: XRangeTooltipChunk;
    interaction: XRangeInteractionItem;
}>()({
    type: 'x-range',
    series: {
        optionsDefaults: xRangeDefaults,
        validate: ({series, seriesOptions}) => {
            const options = seriesOptions?.['x-range'];
            validateBoolean(series.grouping, 'x-range.grouping');
            validateString(series.groupId, 'x-range.groupId');
            validateBarPadding(series.barPadding);
            validateBarPadding(options?.groupPadding, 'groupPadding');
            validateBarPadding(options?.barPadding ?? undefined);
            validateBarMaxWidth(options?.barMaxWidth ?? undefined);
        },
        prepare: prepareXRangeSeries,
    },
    axes: {
        x: {
            getData: ({series}) => ({
                values: series.flatMap((item) =>
                    item.data.flatMap((point) =>
                        point.x0 !== null && point.x1 !== null ? [point.x0, point.x1] : [],
                    ),
                ),
                domainValues: series.flatMap((item) =>
                    item.data.flatMap((point) => [point.x0, point.x1]),
                ),
            }),
        },
        y: {
            bandPadding: 0.5,
            getBandValues: ({series}) =>
                series.some((item) => item.grouping) ? getXRangeYValues(series) : [],
        },
    },
    colorScale: {
        getValue: getXRangeWidth,
    },
    layers: {
        prepareData: prepareShapeData,
        render: renderShapes,
    },
    zoom: {
        types: ['x'],
        defaultType: 'x',
        filterData: ({series, viewport}) =>
            filterPoints(series.data, viewport, {
                isXInRange: (point, axis) =>
                    isValueInAxisRange(point.x0, axis) || isValueInAxisRange(point.x1, axis),
            }),
    },
    interaction: {
        prepareNearestData,
        getTargetElements,
    },
    tooltip: {
        prepareData: getTooltipData,
        getValue: ({item, xAxis}) =>
            xAxis?.type === 'category' ? undefined : getXRangeWidth(item.data),
        header: {getValue: getTooltipYValue, axis: 'y', priority: 1},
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
                    {
                        id: 'value',
                        // The `value` of custom row renderers: the range in the series format.
                        // The tooltip renders it with the resolved format through `formatValue`.
                        source: ({item}) =>
                            formatXRange(item.data, getSourceValueFormat(item.series)),
                        // Number and date formats format each end, unless `value` already has
                        // the range in this very format. A custom formatter gets the range from
                        // `source` once, as custom formats of other series do.
                        formatValue: ({item, value, format}) => {
                            if (format?.type === 'custom') {
                                return getFormattedValue({value: String(value), format});
                            }

                            return format === getSourceValueFormat(item.series)
                                ? String(value)
                                : formatXRange(item.data, format);
                        },
                        align: 'end',
                    },
                ],
            },
        ],
    },
});
