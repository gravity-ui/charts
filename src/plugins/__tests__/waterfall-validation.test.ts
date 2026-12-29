import {builtInSeriesRegistry as registry} from '~core/series/seriesRegistry';
import {validateData} from '~core/validation';

import {CHART_ERROR_CODE} from '../../libs';
import type {LineSeries, ValueFormat, WaterfallSeries} from '../../types';

describe('waterfall series count', () => {
    const income: WaterfallSeries = {
        type: 'waterfall',
        name: 'Income',
        data: [{x: 0, y: 100}],
    };
    const expenses: WaterfallSeries = {
        type: 'waterfall',
        name: 'Expenses',
        data: [{x: 1, y: -30}],
    };
    const target: LineSeries = {
        type: 'line',
        name: 'Target',
        data: [{x: 0, y: 80}],
    };

    test.each([
        {scenario: 'adjacent', series: [income, expenses]},
        {scenario: 'separated by a line series', series: [income, target, expenses]},
    ])('rejects two waterfall series that are $scenario', ({series}) => {
        expect(() => validateData({series: {data: series}}, registry)).toThrow(
            expect.objectContaining({
                code: CHART_ERROR_CODE.INVALID_DATA,
                message: 'A chart supports at most one waterfall series',
            }),
        );
    });

    test('accepts a single waterfall series alongside a line series', () => {
        expect(() => validateData({series: {data: [income, target]}}, registry)).not.toThrow();
    });
});

function validateConnectors(connectors: unknown) {
    const series: WaterfallSeries = {
        type: 'waterfall',
        name: 'Balance',
        data: [{x: 0, y: 10}],
        // Exercise runtime input that does not necessarily conform to the public type.
        connectors: connectors as WaterfallSeries['connectors'],
    };
    validateData({series: {data: [series]}}, registry);
}

describe('waterfall connector validation', () => {
    test.each([undefined, {}, {enabled: undefined}, {enabled: true}, {enabled: false}])(
        'accepts valid options: %j',
        (connectors) => {
            expect(() => validateConnectors(connectors)).not.toThrow();
        },
    );

    test.each(['false', 'true', 0, 1, null, [], {}])(
        'rejects non-boolean enabled: %j',
        (enabled) => {
            expect(() => validateConnectors({enabled})).toThrow(
                expect.objectContaining({
                    code: CHART_ERROR_CODE.INVALID_DATA,
                    message: 'waterfall.connectors.enabled must be a boolean',
                }),
            );
        },
    );

    test.each([null, false, 'false', 0, []])('rejects invalid options: %j', (connectors) => {
        expect(() => validateConnectors(connectors)).toThrow(
            expect.objectContaining({
                code: CHART_ERROR_CODE.INVALID_DATA,
                message: 'waterfall.connectors must be an object',
            }),
        );
    });
});

describe('waterfall subtotals', () => {
    test.each([
        {data: [{role: 'subtotal', total: true}]},
        {data: [{role: 'total', total: false}]},
        {data: [{role: 'change', total: true}]},
        {data: [{role: 'quarter'}]},
        {subtotal: null},
        {subtotal: {color: 1}},
        {subtotal: {legend: {itemText: false}}},
        {subtotal: {legend: {enabled: 'false'}}},
        {subtotal: {tooltip: []}},
        {subtotal: {tooltip: {valueFormat: {type: 'custom'}}}},
        {subtotal: {dataLabels: {enabled: 0}}},
        {subtotal: {dataLabels: {format: 'number'}}},
    ])('rejects invalid declarations: %j', (options) => {
        const series = {type: 'waterfall', name: 'Balance', data: [{y: 1}], ...options};
        expect(() => validateData({series: {data: [series as WaterfallSeries]}}, registry)).toThrow(
            expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
        );
    });

    test.each([
        {precision: 21, path: 'dataLabels.format'},
        {precision: -1, path: 'tooltip.valueFormat'},
        {precision: 0.5, path: 'dataLabels.format'},
    ] as const)('rejects precision $precision at subtotal.$path', ({precision, path}) => {
        const format = {type: 'number', precision} as const;
        const series: WaterfallSeries = {
            type: 'waterfall',
            name: 'Balance',
            data: [{role: 'subtotal'}],
            subtotal:
                path === 'dataLabels.format'
                    ? {dataLabels: {format}}
                    : {tooltip: {valueFormat: format}},
        };

        expect(() => validateData({series: {data: [series]}}, registry)).toThrow(
            expect.objectContaining({
                code: CHART_ERROR_CODE.INVALID_DATA,
                message: `waterfall.subtotal.${path}.precision must be "auto" or an integer from 0 to 20`,
            }),
        );
    });

    test.each([undefined, 'auto', 0, 20] as const)(
        'accepts a subtotal precision of %s',
        (precision) => {
            const series: WaterfallSeries = {
                type: 'waterfall',
                name: 'Balance',
                data: [{role: 'subtotal'}],
                subtotal: {dataLabels: {format: {type: 'number', precision}}},
            };

            expect(() => validateData({series: {data: [series]}}, registry)).not.toThrow();
        },
    );

    test.each([
        {options: {multiplier: 'abc'}, path: 'dataLabels.format.multiplier'},
        {options: {multiplier: Infinity}, path: 'tooltip.valueFormat.multiplier'},
        {options: {prefix: {toString: null}}, path: 'dataLabels.format.prefix'},
        {options: {postfix: 1}, path: 'tooltip.valueFormat.postfix'},
        {options: {showRankDelimiter: 'false'}, path: 'tooltip.valueFormat.showRankDelimiter'},
        {options: {format: 'currency'}, path: 'dataLabels.format.format'},
        {options: {labelMode: false}, path: 'dataLabels.format.labelMode'},
        {options: {lang: 'en_US'}, path: 'tooltip.valueFormat.lang'},
        {options: {lang: ['en']}, path: 'dataLabels.format.lang'},
        {options: {units: 'bytes'}, path: 'tooltip.valueFormat.units'},
        {options: {units: {factor: 1024}}, path: 'dataLabels.format.units.postfix'},
        {options: {units: {scale: [null]}}, path: 'dataLabels.format.units.scale[0]'},
        {
            options: {units: {scale: {base: 1000}}},
            path: 'tooltip.valueFormat.units.scale.postfixes',
        },
        {
            options: {units: {scale: [{factor: 1, postfix: {en: 1}}]}},
            path: 'dataLabels.format.units.scale[0].postfix.en',
        },
        {
            options: {units: {scale: [{factor: -1, postfix: 'B'}]}},
            path: 'dataLabels.format.units.scale[0].factor',
        },
    ])('rejects invalid numeric format at subtotal.$path', ({options, path}) => {
        const format = {type: 'number', ...options} as ValueFormat;
        const series: WaterfallSeries = {
            type: 'waterfall',
            name: 'Balance',
            data: [{role: 'subtotal'}],
            subtotal: path.startsWith('tooltip')
                ? {tooltip: {valueFormat: format}}
                : {dataLabels: {format}},
        };

        expect(() => validateData({series: {data: [series]}}, registry)).toThrow(
            expect.objectContaining({
                code: CHART_ERROR_CODE.INVALID_DATA,
                message: expect.stringContaining(`waterfall.subtotal.${path} must`),
            }),
        );
    });

    test.each([0, -1000])('accepts a subtotal multiplier of %s', (multiplier) => {
        const series: WaterfallSeries = {
            type: 'waterfall',
            name: 'Balance',
            data: [{role: 'subtotal'}],
            subtotal: {
                dataLabels: {
                    format: {
                        type: 'number',
                        format: 'number',
                        multiplier,
                        prefix: '',
                        postfix: ' USD',
                        showRankDelimiter: false,
                    },
                },
            },
        };

        expect(() => validateData({series: {data: [series]}}, registry)).not.toThrow();
    });

    test.each([
        {factor: 1024, postfix: {en: 'KB', ru: 'КБ'}},
        {
            scale: [
                {factor: 1, postfix: 'B'},
                {factor: 1024, postfix: 'KB'},
            ],
            delimiter: '',
        },
        {scale: {base: 1000, postfixes: ['', {en: 'K'}]}},
        {scale: []},
    ])('accepts a subtotal unit scale %j with a BCP 47 locale', (units) => {
        const series: WaterfallSeries = {
            type: 'waterfall',
            name: 'Balance',
            data: [{role: 'subtotal'}],
            subtotal: {dataLabels: {format: {type: 'number', units, lang: 'en-GB'}}},
        };

        expect(() => validateData({series: {data: [series]}}, registry)).not.toThrow();
    });
});
