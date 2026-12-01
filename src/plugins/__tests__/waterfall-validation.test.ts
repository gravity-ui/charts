import {validateData} from '~core/validation';

import {CHART_ERROR_CODE} from '../../libs';
import type {WaterfallSeries} from '../../types';

function validateConnectors(connectors: unknown) {
    const series: WaterfallSeries = {
        type: 'waterfall',
        name: 'Balance',
        data: [{x: 0, y: 10}],
        // Exercise runtime input that does not necessarily conform to the public type.
        connectors: connectors as WaterfallSeries['connectors'],
    };
    validateData({series: {data: [series]}});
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
        expect(() => validateData({series: {data: [series as WaterfallSeries]}})).toThrow(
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

        expect(() => validateData({series: {data: [series]}})).toThrow(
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

            expect(() => validateData({series: {data: [series]}})).not.toThrow();
        },
    );
});
