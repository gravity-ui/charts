import type * as UikitI18n from '@gravity-ui/uikit/i18n';

import {CHART_ERROR_CODE, ChartError} from '../../../libs';
import type * as Errors from '../errors';
import {chartDataError, translateChartError} from '../errors';

import {getErrorsTranslate} from './utils';

/**
 * Loads the errors module with keysets whose plain translate function returns the key itself, as it
 * does when neither the global uikit language nor its fallback has the text (for example, 'fr' with
 * 'pt'). Their `useTranslation` is the real one.
 */
function loadErrorsWithoutGlobalTexts() {
    let errors: typeof Errors | undefined;
    try {
        jest.isolateModules(() => {
            jest.doMock('@gravity-ui/uikit/i18n', () => {
                const actual = jest.requireActual<typeof UikitI18n>('@gravity-ui/uikit/i18n');
                return {
                    ...actual,
                    addComponentKeysets: (...args: Parameters<typeof actual.addComponentKeysets>) =>
                        Object.assign((key: string) => key, actual.addComponentKeysets(...args)),
                };
            });
            errors = jest.requireActual<typeof Errors>('../errors');
        });
    } finally {
        jest.dontMock('@gravity-ui/uikit/i18n');
    }

    if (!errors) {
        throw new Error('The errors module was not loaded');
    }
    return errors;
}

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

    test('chartDataError leaves a placeholder without a parameter as is', () => {
        const error = chartDataError(CHART_ERROR_CODE.INVALID_DATA, 'label_invalid-y-axis-index', {
            index: 2,
        });

        expect(error.message).toBe(
            'Y axis index "2" does not refer to an existing axis (series: "{{seriesName}}")',
        );
    });

    test('chartDataError builds the English message when the global language has no text', () => {
        const errors = loadErrorsWithoutGlobalTexts();
        const error = errors.chartDataError(
            CHART_ERROR_CODE.INVALID_DATA,
            'label_invalid-y-axis-index',
            {index: 2, seriesName: 'Revenue'},
        );

        expect(errors.chartDataError(CHART_ERROR_CODE.NO_DATA, 'label_no-data').message).toBe(
            'No data',
        );
        expect(errors.translateChartError(error, getErrorsTranslate('fr', 'pt'))).toMatchObject({
            message: 'Y axis index "2" does not refer to an existing axis (series: "Revenue")',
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

    test('translateChartError keeps the English message when neither language has the text', () => {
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
