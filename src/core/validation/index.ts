import isEmpty from 'es-toolkit/compat/isEmpty';

import type {ChartData, ChartInteractionItem, ChartTooltip, MeaningfulAny} from '~core/types';

import {CHART_ERROR_CODE, ChartError} from '../../libs';
import {TOOLTIP_TOTALS_BUILT_IN_AGGREGATION} from '../constants';
import {chartDataError} from '../i18n/errors';
import type {SeriesRegistry} from '../series/seriesRegistry';
import {findSeriesPlugin, getRegisteredSeriesTypes} from '../series/seriesRegistry';
import {parseNonNegativeSize} from '../utils/math';

import {validateLocale, validateObject} from './helpers';
import {validateAxes} from './validate-axes';

type GetTypeOfResult = ReturnType<typeof getTypeOf>;

function getTypeOf(value: unknown) {
    return typeof value;
}

const AVAILABLE_TOOLTIP_TOTALS_BUILT_IN_AGGREGATIONS = Object.values(
    TOOLTIP_TOTALS_BUILT_IN_AGGREGATION,
);
const AVAILABLE_TOOLTIP_TOTALS_AGGREGATION_TYPES: GetTypeOfResult[] = ['function', 'string'];

function validateTooltip({tooltip}: {tooltip?: ChartTooltip}) {
    if (!tooltip) {
        return;
    }

    if (tooltip.totals) {
        const aggregation = tooltip.totals.aggregation;

        if (aggregation) {
            const aggregationType = getTypeOf(aggregation);

            if (!AVAILABLE_TOOLTIP_TOTALS_AGGREGATION_TYPES.includes(aggregationType)) {
                throw chartDataError(
                    CHART_ERROR_CODE.INVALID_DATA,
                    'label_invalid-tooltip-totals-aggregation-type',
                );
            }

            if (
                typeof aggregation === 'string' &&
                !AVAILABLE_TOOLTIP_TOTALS_BUILT_IN_AGGREGATIONS.includes(aggregation)
            ) {
                throw chartDataError(
                    CHART_ERROR_CODE.INVALID_DATA,
                    'label_invalid-tooltip-totals-aggregation-type-str',
                    {
                        values: AVAILABLE_TOOLTIP_TOTALS_BUILT_IN_AGGREGATIONS,
                    },
                );
            }
        }
    }
}

export function validateData<TItem extends ChartInteractionItem>(
    data?: ChartData<MeaningfulAny, TItem>,
    plugins?: SeriesRegistry,
) {
    if (
        isEmpty(data) ||
        isEmpty(data.series) ||
        isEmpty(data.series.data) ||
        data.series.data.every((s) => isEmpty(s.data))
    ) {
        throw chartDataError(CHART_ERROR_CODE.NO_DATA, 'label_no-data');
    }

    const itemMaxRowCount = data.legend?.itemMaxRowCount;
    if (
        itemMaxRowCount !== undefined &&
        (!Number.isInteger(itemMaxRowCount) || itemMaxRowCount < 1)
    ) {
        throw new ChartError({
            code: CHART_ERROR_CODE.INVALID_DATA,
            message: 'legend.itemMaxRowCount must be a positive integer',
        });
    }

    const rowGap = data.legend?.rowGap;
    if (rowGap !== undefined && parseNonNegativeSize(rowGap)?.unit !== 'px') {
        throw new ChartError({
            code: CHART_ERROR_CODE.INVALID_DATA,
            message: 'legend.rowGap must be a finite, nonnegative number or decimal px string',
        });
    }

    const clickMode = data.chart?.events?.clickMode;
    if (clickMode !== undefined && clickMode !== 'plot' && clickMode !== 'tooltip') {
        throw new ChartError({
            code: CHART_ERROR_CODE.INVALID_DATA,
            message: 'chart.events.clickMode must be "plot" or "tooltip"',
        });
    }

    validateObject(data.formats, 'formats');
    validateObject(data.formats?.number, 'formats.number');
    validateLocale(data.formats?.number?.lang, 'formats.number.lang');

    validateAxes({xAxis: data.xAxis, yAxis: data.yAxis});
    validateTooltip({tooltip: data.tooltip});

    if (data.series.data.some((s) => isEmpty(s.data))) {
        throw new ChartError({
            code: CHART_ERROR_CODE.INVALID_DATA,
            message: 'You should specify data for all series',
        });
    }

    const checkedOptions = new Set<string>();
    data.series.data.forEach((series) => {
        const plugin = findSeriesPlugin(series.type, plugins);
        if (!plugin) {
            throw chartDataError(CHART_ERROR_CODE.INVALID_DATA, 'label_invalid-series-type', {
                types: [...getRegisteredSeriesTypes(), ...(plugins?.keys() ?? [])].join(', '),
            });
        }

        if (plugin.series.validateOptions && !checkedOptions.has(series.type)) {
            plugin.series.validateOptions(data.series.options ?? {});
            checkedOptions.add(series.type);
        }
        plugin.series.validate?.({
            series,
            allSeries: data.series.data,
            seriesOptions: data.series.options,
            xAxis: data.xAxis,
            yAxis: data.yAxis,
            chartNumberFormat: data.formats?.number,
        });
    });
}
