import type {ChartError} from '../../../libs';
import {CHART_ERROR_CODE} from '../../../libs';
import {DASH_STYLE} from '../../constants';
import {i18n as t} from '../../i18n/errors';
import {validateAxes} from '../validate-axes';

type Args = Parameters<typeof validateAxes>[0];

describe('validation/validateAxes', () => {
    const validGridDashStyles = [undefined, ...Object.values(DASH_STYLE)];
    const invalidGridDashStyles = [null, 'dashed', '', 1, false, {}];

    test.each(validGridDashStyles)('accepts grid dash style %s on X and Y axes', (dashStyle) => {
        expect(() =>
            validateAxes(
                {
                    xAxis: {grid: {dashStyle}},
                    yAxis: [{grid: {dashStyle}}, {grid: {dashStyle}}],
                },
                t,
            ),
        ).not.toThrow();
    });

    test.each(invalidGridDashStyles)(
        'rejects invalid grid dash style %j on every axis',
        (dashStyle) => {
            const invalidAxes = [
                {xAxis: {grid: {dashStyle}}},
                {yAxis: [{grid: {dashStyle}}]},
                {yAxis: [{}, {grid: {enabled: false, dashStyle}}]},
            ];

            for (const args of invalidAxes) {
                expect(() => validateAxes(args as Args, t)).toThrow(
                    expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
                );
            }
        },
    );

    test.each([{xAxis: {type: 'unknown'}}, {yAxis: [{type: 'unknown'}]}])(
        'validateAxes should throw an error in case of invalid axis type (data: %j)',
        (data) => {
            let error: ChartError | null = null;

            try {
                validateAxes(data as Args, t);
            } catch (e) {
                error = e as ChartError;
            }

            expect(error?.code).toEqual(CHART_ERROR_CODE.INVALID_DATA);
        },
    );

    test.each([1, '1', {}, null])(
        'validateAxes should throw an error in case of invalid labels.html type (data: %j)',
        (html) => {
            let xAxisError: ChartError | null = null;
            let yAxisError: ChartError | null = null;

            try {
                validateAxes({xAxis: {labels: {html: html as boolean}}}, t);
            } catch (e) {
                xAxisError = e as ChartError;
            }

            try {
                validateAxes({yAxis: [{labels: {html: html as boolean}}]}, t);
            } catch (e) {
                yAxisError = e as ChartError;
            }

            expect(xAxisError?.code).toEqual(CHART_ERROR_CODE.INVALID_DATA);
            expect(yAxisError?.code).toEqual(CHART_ERROR_CODE.INVALID_DATA);
        },
    );

    test.each<Args>([
        {xAxis: {labels: {html: true}, type: 'linear'}},
        {yAxis: [{labels: {html: true}, type: 'linear'}]},
    ])(
        'validateAxes should throw an error in case of using html labels with non-category axis type (data: %j)',
        (args) => {
            let error: ChartError | null = null;

            try {
                validateAxes(args, t);
            } catch (e) {
                error = e as ChartError;
            }

            expect(error?.code).toEqual(CHART_ERROR_CODE.INVALID_DATA);
        },
    );

    test.each<Args>([
        {
            xAxis: {
                type: 'category',
                categories: ['a', 'b', 'a'],
            },
        },
        {
            yAxis: [
                {
                    type: 'category',
                    categories: ['x', 'y', 'x'],
                },
            ],
        },
        {
            xAxis: {
                type: 'category',
                categories: ['a', 'b', 'c'],
            },
            yAxis: [
                {
                    type: 'category',
                    categories: ['a', 'b', 'c'],
                },
                {
                    type: 'category',
                    categories: ['x', 'y', 'x'],
                },
            ],
        },
    ])('validateAxes should throw an error in case of duplicate categories (data: %j)', (args) => {
        let error: ChartError | null = null;

        try {
            validateAxes(args, t);
        } catch (e) {
            error = e as ChartError;
        }

        expect(error?.code).toEqual(CHART_ERROR_CODE.INVALID_DATA);
    });
    test.each<Args>([{xAxis: {type: 'category', categories: []}}, {yAxis: [{type: 'category'}]}])(
        'validateAxes should throw an error in case of missing categories (data: %j)',
        (args) => {
            let error: ChartError | null = null;

            try {
                validateAxes(args, t);
            } catch (e) {
                error = e as ChartError;
            }

            expect(error?.code).toEqual(CHART_ERROR_CODE.INVALID_DATA);
        },
    );

    test.each<Args>([
        {
            xAxis: {
                type: 'category',
                categories: ['a', 'b', 'c'],
            },
            yAxis: [
                {
                    type: 'category',
                    categories: ['x', 'y', 'z'],
                },
            ],
        },
        {
            xAxis: {
                type: 'linear',
            },
            yAxis: [
                {
                    type: 'datetime',
                },
            ],
        },
    ])(
        'validateAxes should not throw an error when categories are unique or axis is not category type (data: %j)',
        (args) => {
            let error: ChartError | null = null;

            try {
                validateAxes(args, t);
            } catch (e) {
                error = e as ChartError;
            }

            expect(error).toBeNull();
        },
    );
    test.each<Args>([
        {yAxis: [{}, {}, {}]},
        {yAxis: [{position: 'left'}, {position: 'left'}]},
        {yAxis: [{position: 'right'}, {position: 'right'}]},
        {yAxis: [{plotIndex: 1}, {plotIndex: 1}, {plotIndex: 1}]},
        {
            yAxis: [
                {position: 'left', plotIndex: 2},
                {position: 'left', plotIndex: 2},
            ],
        },
        {yAxis: [{type: 'category', categories: ['a', 'b']}, {type: 'linear'}]},
        {yAxis: [{type: 'linear'}, {type: 'category', categories: ['a', 'b']}]},
        {
            yAxis: [
                {type: 'category', categories: ['a', 'b']},
                {type: 'category', categories: ['x', 'y']},
            ],
        },
    ])('validateAxes should throw an error in case of inconsistent yAxis (data: %j)', (args) => {
        let error: ChartError | null = null;

        try {
            validateAxes(args, t);
        } catch (e) {
            error = e as ChartError;
        }

        expect(error?.code).toEqual(CHART_ERROR_CODE.INVALID_DATA);
    });

    test.each<Args>([
        {yAxis: [{}, {}]},
        {yAxis: [{}, {position: 'right'}]},
        {yAxis: [{plotIndex: 0}, {plotIndex: 1}]},
        {
            yAxis: [
                {position: 'left', plotIndex: 0},
                {position: 'left', plotIndex: 1},
                {position: 'right', plotIndex: 0},
                {position: 'right', plotIndex: 1},
            ],
        },
        {
            yAxis: [
                {plotIndex: 0}, // left
                {plotIndex: 0}, // right
                {plotIndex: 1}, // left
                {plotIndex: 1}, // right
            ],
        },
        {
            yAxis: [
                {type: 'linear', plotIndex: 0},
                {type: 'datetime', plotIndex: 0},
            ],
        },
    ])('validateAxes should not throw an error in case of consistent yAxis (data: %j)', (args) => {
        let error: ChartError | null = null;

        try {
            validateAxes(args, t);
        } catch (e) {
            error = e as ChartError;
        }

        expect(error).toBeNull();
    });
});
