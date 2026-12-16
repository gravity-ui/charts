import type {ValidateSeriesArgs} from '~core/series/plugin';
import {
    validateEnabled,
    validateObject,
    validateString,
    validateValueFormat,
} from '~core/validation/helpers';

import {CHART_ERROR_CODE, ChartError} from '../../libs';
import {validateBarLabelPlacement} from '../bar-label-placement';

import type {WaterfallSeries} from './public-types';

function invalid(message: string): never {
    throw new ChartError({code: CHART_ERROR_CODE.INVALID_DATA, message: `waterfall.${message}`});
}

export function validateWaterfallSeries({
    series,
    allSeries,
    t,
}: ValidateSeriesArgs<WaterfallSeries>) {
    const waterfallCount = allSeries.filter((item) => item.type === 'waterfall').length;
    if (waterfallCount > 1) {
        throw new ChartError({
            code: CHART_ERROR_CODE.INVALID_DATA,
            message: 'A chart supports at most one waterfall series',
        });
    }

    validateBarLabelPlacement(series.dataLabels, t);
    validateEnabled(series.connectors, 'waterfall.connectors');

    const {subtotal} = series;
    validateObject(subtotal, 'waterfall.subtotal');
    if (subtotal) {
        validateString(subtotal.name, 'waterfall.subtotal.name');
        validateString(subtotal.color, 'waterfall.subtotal.color');
        validateEnabled(subtotal.legend, 'waterfall.subtotal.legend');
        validateString(subtotal.legend?.itemText, 'waterfall.subtotal.legend.itemText');
        validateEnabled(subtotal.tooltip, 'waterfall.subtotal.tooltip');
        validateValueFormat(
            subtotal.tooltip?.valueFormat,
            'waterfall.subtotal.tooltip.valueFormat',
        );
        validateEnabled(subtotal.dataLabels, 'waterfall.subtotal.dataLabels');
        validateValueFormat(subtotal.dataLabels?.format, 'waterfall.subtotal.dataLabels.format');
    }

    series.data.forEach(({role, total}, index) => {
        if (role === undefined) return;
        if (role !== 'change' && role !== 'subtotal' && role !== 'total') {
            invalid(`data[${index}].role must be "change", "subtotal", or "total"`);
        }
        if (total !== undefined && total !== (role === 'total')) {
            invalid(`data[${index}].role conflicts with total`);
        }
    });
}
