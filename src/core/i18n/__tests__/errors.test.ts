import {CHART_ERROR_CODE, ChartError} from '../../../libs';
import {chartDataError, translateChartError} from '../errors';

import {getErrorsTranslate} from './utils';

describe('core/i18n/errors', () => {
    test('chartDataError keeps the code, the message key and its parameters', () => {
        const error = chartDataError(CHART_ERROR_CODE.INVALID_DATA, 'label_invalid-y-axis-index', {
            index: 2,
            seriesName: 'Revenue',
        });

        expect(error).toBeInstanceOf(ChartError);
        expect(error).toMatchObject({
            code: CHART_ERROR_CODE.INVALID_DATA,
            message: 'Y axis index "2" does not refer to an existing axis (series: "Revenue")',
            messageKey: 'label_invalid-y-axis-index',
            messageParams: {index: 2, seriesName: 'Revenue'},
        });
    });

    test('translateChartError translates a keyed error and keeps its code, key and parameters', () => {
        const error = chartDataError(CHART_ERROR_CODE.INVALID_DATA, 'label_invalid-y-axis-index', {
            index: 2,
            seriesName: 'Revenue',
        });

        const translated = translateChartError(error, getErrorsTranslate('ru'));

        expect(translated).toBeInstanceOf(ChartError);
        expect(translated).toMatchObject({
            code: CHART_ERROR_CODE.INVALID_DATA,
            message: 'Индекс оси Y "2" не соответствует существующей оси (серия: "Revenue")',
            messageKey: 'label_invalid-y-axis-index',
            messageParams: {index: 2, seriesName: 'Revenue'},
            stack: error.stack,
        });
    });

    test('translateChartError keeps the original message when neither language has the text', () => {
        const error = chartDataError(CHART_ERROR_CODE.INVALID_DATA, 'label_invalid-y-axis-index', {
            index: 2,
            seriesName: 'Revenue',
        });

        const translated = translateChartError(error, getErrorsTranslate('fr', 'pt'));

        expect(translated).toBeInstanceOf(ChartError);
        expect(translated).toMatchObject({
            code: CHART_ERROR_CODE.INVALID_DATA,
            message: 'Y axis index "2" does not refer to an existing axis (series: "Revenue")',
            messageKey: 'label_invalid-y-axis-index',
            messageParams: {index: 2, seriesName: 'Revenue'},
            stack: error.stack,
        });
    });

    test.each([
        new ChartError({
            code: CHART_ERROR_CODE.INVALID_DATA,
            message: 'legend.itemMaxRowCount must be a positive integer',
        }),
        new Error('Chart host is unavailable'),
        'Unknown failure',
    ])('translateChartError returns an error without a message key unchanged: %p', (error) => {
        expect(translateChartError(error, getErrorsTranslate('ru'))).toBe(error);
    });
});
