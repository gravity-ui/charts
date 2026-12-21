import {FORMAT_UNITS_BYTES} from '../../../libs/format-number/presets';
import type {FormatNumberOptions} from '../../../libs/format-number/types';
import type {CustomFormatContext, ValueFormat} from '../../../types';
import {getFormattedValue, resolveNumberFormatLang, resolveValueFormatLang} from '../format';

describe('getFormattedValue', () => {
    describe('without format', () => {
        test('returns String(value) for number', () => {
            expect(getFormattedValue({value: 42})).toBe('42');
        });

        test('returns String(value) for string', () => {
            expect(getFormattedValue({value: 'hello'})).toBe('hello');
        });

        test('returns "null" for null', () => {
            expect(getFormattedValue({value: null})).toBe('null');
        });

        test('returns "undefined" for undefined', () => {
            expect(getFormattedValue({value: undefined})).toBe('undefined');
        });
    });

    describe('type: "number"', () => {
        test('formats number with precision', () => {
            // Locale-agnostic: decimal separator may be "." or ",".
            expect(
                getFormattedValue({value: 1.2345, format: {type: 'number', precision: 2}}),
            ).toMatch(/^1[.,]23$/);
        });

        test('formats as percent', () => {
            expect(
                getFormattedValue({
                    value: 0.156,
                    format: {type: 'number', format: 'percent', precision: 1},
                }),
            ).toMatch(/^15[.,]6%$/);
        });

        test('applies custom units scale (object form)', () => {
            expect(
                getFormattedValue({
                    value: 1536,
                    format: {
                        type: 'number',
                        precision: 1,
                        units: {scale: {base: 1024, postfixes: ['B', 'KB', 'MB']}},
                    },
                }),
            ).toMatch(/^1[.,]5 KB$/);
        });

        test('applies custom units scale (array form, non-linear)', () => {
            expect(
                getFormattedValue({
                    value: 3600,
                    format: {
                        type: 'number',
                        units: {
                            scale: [
                                {factor: 1, postfix: 's'},
                                {factor: 60, postfix: 'min'},
                                {factor: 3600, postfix: 'h'},
                            ],
                        },
                    },
                }),
            ).toBe('1 h');
        });

        test('falls back to String(value) when value is not a number', () => {
            expect(getFormattedValue({value: 'abc', format: {type: 'number', precision: 2}})).toBe(
                'abc',
            );
        });
    });

    describe('type: "date"', () => {
        // 2024-01-15 00:00:00 UTC
        const MIDNIGHT_JAN15 = 1705276800000;

        test('formats timestamp with provided format', () => {
            expect(
                getFormattedValue({
                    value: MIDNIGHT_JAN15,
                    format: {type: 'date', format: 'YYYY-MM-DD'},
                }),
            ).toBe('2024-01-15');
        });

        test('falls back to String(value) for invalid date', () => {
            expect(getFormattedValue({value: 'not-a-date', format: {type: 'date'}})).toBe(
                'not-a-date',
            );
        });
    });

    describe('type: "custom"', () => {
        test('invokes formatter with raw value and returns its result', () => {
            const formatter = jest.fn(({value}) => `v:${value}`);

            expect(getFormattedValue({value: 42, format: {type: 'custom', formatter}})).toBe(
                'v:42',
            );
            expect(formatter).toHaveBeenCalledTimes(1);
            expect(formatter).toHaveBeenCalledWith({value: 42});
        });

        test('passes an explicitly provided formatter context', () => {
            interface TestFormatContext extends CustomFormatContext {
                percentage?: number;
            }

            const formatter = jest.fn(
                ({value, percentage}: TestFormatContext) => `${value}:${percentage}`,
            );
            const format: ValueFormat<TestFormatContext> = {type: 'custom', formatter};

            expect(
                getFormattedValue({
                    value: 42,
                    format,
                    context: {percentage: 0.25},
                }),
            ).toBe('42:0.25');
            expect(formatter).toHaveBeenCalledWith({value: 42, percentage: 0.25});
        });

        test('works for string values', () => {
            expect(
                getFormattedValue({
                    value: 'apple',
                    format: {
                        type: 'custom',
                        formatter: ({value}) => String(value).toUpperCase(),
                    },
                }),
            ).toBe('APPLE');
        });

        test('works for null values', () => {
            expect(
                getFormattedValue({
                    value: null,
                    format: {
                        type: 'custom',
                        formatter: ({value}) => (value === null ? '—' : String(value)),
                    },
                }),
            ).toBe('—');
        });

        test('works for undefined values', () => {
            expect(
                getFormattedValue({
                    value: undefined,
                    format: {
                        type: 'custom',
                        formatter: ({value}) => (value === undefined ? 'n/a' : String(value)),
                    },
                }),
            ).toBe('n/a');
        });
    });
});

describe('resolveValueFormatLang', () => {
    test('fills the chart language into a number format without lang', () => {
        const format: ValueFormat = {type: 'number', precision: 1};
        const resolved = resolveValueFormatLang(format, {lang: 'en'});

        expect(resolved).toEqual({type: 'number', precision: 1, lang: 'en'});
        expect(resolved).not.toBe(format);
        expect(getFormattedValue({value: 1234.5, format: resolved})).toBe('1,234.5');
    });

    test('keeps the lang of the format over the chart language', () => {
        const format: ValueFormat = {type: 'number', lang: 'ru'};

        expect(resolveValueFormatLang(format, {lang: 'en'})).toBe(format);
    });

    test('treats an undefined lang of the format as absent', () => {
        const format: ValueFormat = {type: 'number', lang: undefined};

        expect(resolveValueFormatLang(format, {lang: 'en'})).toEqual({type: 'number', lang: 'en'});
    });

    test.each([undefined, {}, {lang: undefined}])(
        'returns the same format when the chart has no language (%p)',
        (chartNumberFormat) => {
            const format: ValueFormat = {type: 'number'};

            expect(resolveValueFormatLang(format, chartNumberFormat)).toBe(format);
        },
    );

    test('keeps an absent format absent', () => {
        expect(resolveValueFormatLang(undefined, {lang: 'en'})).toBeUndefined();
    });

    test.each<ValueFormat>([
        {type: 'date', format: 'YYYY'},
        {type: 'custom', formatter: ({value}) => String(value)},
    ])('returns a $type format as is', (format) => {
        expect(resolveValueFormatLang(format, {lang: 'en'})).toBe(format);
    });

    test('keeps the units object and does not mutate the format', () => {
        const format: ValueFormat = Object.freeze({type: 'number', units: FORMAT_UNITS_BYTES});
        const resolved = resolveValueFormatLang(format, {lang: 'en'});

        expect(format).toEqual({type: 'number', units: FORMAT_UNITS_BYTES});
        expect(resolved?.type === 'number' && resolved.units).toBe(FORMAT_UNITS_BYTES);
        expect(getFormattedValue({value: 1536, format})).toBe('1,5 КБ');
        expect(getFormattedValue({value: 1536, format: resolved})).toBe('1.5 KB');
    });
});

describe('resolveNumberFormatLang', () => {
    test('creates options with the chart language when there are none', () => {
        expect(resolveNumberFormatLang(undefined, {lang: 'en'})).toEqual({lang: 'en'});
    });

    test('keeps absent options absent when the chart has no language', () => {
        expect(resolveNumberFormatLang(undefined, {})).toBeUndefined();
        expect(resolveNumberFormatLang(undefined, undefined)).toBeUndefined();
    });

    test('fills the chart language into options without lang', () => {
        const options: FormatNumberOptions = Object.freeze({precision: 2, lang: undefined});
        const resolved = resolveNumberFormatLang(options, {lang: 'en'});

        expect(resolved).toEqual({precision: 2, lang: 'en'});
        expect(options).toEqual({precision: 2, lang: undefined});
    });

    test('keeps the lang of the options over the chart language', () => {
        const options: FormatNumberOptions = {lang: 'ru'};

        expect(resolveNumberFormatLang(options, {lang: 'en'})).toBe(options);
    });

    test('returns the same options when the chart has no language', () => {
        const options: FormatNumberOptions = {precision: 2};

        expect(resolveNumberFormatLang(options, {lang: undefined})).toBe(options);
    });

    test('keeps the units object', () => {
        const options: FormatNumberOptions = {units: FORMAT_UNITS_BYTES};

        expect(resolveNumberFormatLang(options, {lang: 'en'})?.units).toBe(FORMAT_UNITS_BYTES);
    });
});
