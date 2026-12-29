import {builtInSeriesRegistry as registry} from '~core/series/seriesRegistry';
import {validateData} from '~core/validation';

import {CHART_ERROR_CODE} from '../../libs';
import type {AreaSeries, BarXSeries, BarYSeries, ChartData, StackLabelsOptions} from '../../types';

describe.each(['bar-x', 'bar-y', 'area'] as const)('%s stack label validation', (type) => {
    function config(options: StackLabelsOptions = {}) {
        const series: (BarXSeries | BarYSeries | AreaSeries)[] = [10, 20].map((value) => ({
            type,
            name: String(value),
            stacking: 'normal',
            data: [{x: value, y: value}],
        }));
        const data: ChartData = {
            series: {data: series, options: {[type]: {stackLabels: {enabled: true, ...options}}}},
        };
        return {series, data};
    }

    test.each<StackLabelsOptions>([
        {style: {fontSize: '18px'}},
        {format: {type: 'number', precision: 2}},
        {padding: 10},
        {aggregation: () => 10},
        {mode: 'allSigns'},
        {allowOverlap: true},
    ])('rejects conflicting effective options: %j', (override) => {
        const {series, data} = config();
        series[1].stackLabels = override;
        expect(() => validateData(data, registry)).toThrow(
            expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
        );
    });

    test('compares inherited styles and explicit defaults by value', () => {
        const {series, data} = config({style: {fontSize: '18px', fontColor: 'red'}});
        series[1].stackLabels = {
            enabled: true,
            style: {fontColor: 'red', fontSize: '18px'},
            padding: 5,
            aggregation: 'sum',
            mode: 'perSign',
            allowOverlap: false,
        };
        const original = JSON.stringify(data);
        expect(() => validateData(data, registry)).not.toThrow();
        expect(JSON.stringify(data)).toBe(original);
    });

    test.each<{name: string; formats?: ChartData['formats']; lang: string; other: string}>([
        {name: 'the default language', formats: undefined, lang: 'ru', other: 'en'},
        {name: 'the chart language', formats: {number: {lang: 'en'}}, lang: 'en', other: 'ru'},
    ])(
        'compares number formats in the language they are rendered in: $name',
        ({formats, lang, other}) => {
            const {series, data} = config({format: {type: 'number'}});
            data.formats = formats;
            series[1].stackLabels = {format: {type: 'number', lang}};
            expect(() => validateData(data, registry)).not.toThrow();

            for (const format of [
                {type: 'number', lang: other},
                {type: 'number', lang, precision: 2},
            ] as const) {
                series[1].stackLabels = {format};
                expect(() => validateData(data, registry)).toThrow(
                    expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
                );
            }
        },
    );

    test('validates series-only settings, including initially hidden series', () => {
        const {series, data} = config({enabled: false});
        series[0].stackLabels = {enabled: true, style: {fontColor: 'red'}};
        series[1].stackLabels = {enabled: true, style: {fontColor: 'blue'}};
        series[1].visible = false;
        expect(() => validateData(data, registry)).toThrow(
            expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
        );
    });

    test('ignores non-participating and unstacked series', () => {
        const {series, data} = config();
        series[1].stackLabels = {enabled: false, style: {fontColor: 'red'}};
        expect(() => validateData(data, registry)).not.toThrow();
        series[1].stackLabels.enabled = true;
        series[1].stacking = undefined;
        expect(() => validateData(data, registry)).not.toThrow();
    });

    test('checks stack options for series enabled only at a point', () => {
        const {series, data} = config();
        series[1].stackLabels = {enabled: false};
        series[1].data[0].stackLabels = {enabled: true};
        expect(() => validateData(data, registry)).not.toThrow();

        series[1].stackLabels.mode = 'allSigns';
        expect(() => validateData(data, registry)).toThrow(
            expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
        );
    });

    test('allows distinct settings in separate stacks', () => {
        const {series, data} = config();
        series[1].stackId = 'other';
        series[1].stackLabels = {style: {fontColor: 'red'}};
        expect(() => validateData(data, registry)).not.toThrow();
    });

    test.each(['average', '', 42, false, null, {}])(
        'rejects invalid aggregation: %j',
        (aggregation) => {
            const {data} = config();
            Object.assign(data.series.options?.[type]?.stackLabels ?? {}, {aggregation});

            expect(() => validateData(data, registry)).toThrow(
                expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
            );
        },
    );

    test('rejects invalid plugin aggregation even when series override it', () => {
        const {series, data} = config();
        Object.assign(data.series.options?.[type]?.stackLabels ?? {}, {aggregation: 'average'});
        series.forEach((item) => {
            item.stackLabels = {aggregation: 'sum'};
        });

        expect(() => validateData(data, registry)).toThrow(
            expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
        );
    });

    test('rejects invalid aggregation on a disabled series', () => {
        const {series, data} = config();
        series[1].stackLabels = {enabled: false};
        Object.assign(series[1].stackLabels, {aggregation: null});

        expect(() => validateData(data, registry)).toThrow(
            expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
        );
    });

    test('accepts the same aggregation callback on stack participants', () => {
        const aggregation = () => 10;
        const {series, data} = config({aggregation});
        series[1].stackLabels = {aggregation};

        expect(() => validateData(data, registry)).not.toThrow();
    });

    test('rejects distinct aggregation callbacks on stack participants', () => {
        const {series, data} = config({aggregation: () => 10});
        series[1].stackLabels = {aggregation: () => 10};

        expect(() => validateData(data, registry)).toThrow(
            expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
        );
    });

    test('compares custom formatters by identity', () => {
        const format: StackLabelsOptions['format'] = {
            type: 'custom',
            formatter: ({value}) => String(value),
        };
        const {series, data} = config({format});
        series[1].stackLabels = {format: {...format}};
        expect(() => validateData(data, registry)).not.toThrow();
        series[1].stackLabels.format = {type: 'custom', formatter: () => 'other'};
        expect(() => validateData(data, registry)).toThrow(
            expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
        );
    });
});

test.each([null, true, [], {enabled: 'false'}, {enabled: null}])(
    'rejects invalid stack label overrides on a point: %j',
    (stackLabels) => {
        const point = {x: 0, y: 1};
        Object.assign(point, {stackLabels});
        const series: BarXSeries = {
            type: 'bar-x',
            name: 'Sales',
            stacking: 'normal',
            data: [point],
        };

        expect(() => validateData({series: {data: [series]}}, registry)).toThrow(
            expect.objectContaining({
                code: CHART_ERROR_CODE.INVALID_DATA,
                message: expect.stringContaining('data[0].stackLabels'),
            }),
        );
    },
);

test.each(['plugin defaults', 'series settings'])(
    'rejects an unknown stack label mode in %s',
    (location) => {
        const stackLabels: StackLabelsOptions = {enabled: true};
        Object.assign(stackLabels, {mode: 'single'});
        const data: ChartData = {
            series: {
                data: [
                    {
                        type: 'bar-x',
                        name: 'Sales',
                        stacking: 'normal',
                        data: [{x: 0, y: 10}],
                        stackLabels: location === 'series settings' ? stackLabels : undefined,
                    },
                ],
                options: location === 'plugin defaults' ? {'bar-x': {stackLabels}} : undefined,
            },
        };

        expect(() => validateData(data, registry)).toThrow(
            expect.objectContaining({
                code: CHART_ERROR_CODE.INVALID_DATA,
                message: expect.stringContaining('stackLabels.mode'),
            }),
        );
    },
);

test.each(['bar-x', 'area'] as const)(
    '%s allows different total styles on different value axes',
    (type) => {
        const data: ChartData = {
            yAxis: [{position: 'left'}, {position: 'right'}],
            series: {
                data: [0, 1].map((yAxis) => ({
                    type,
                    name: String(yAxis),
                    yAxis,
                    stacking: 'normal',
                    stackLabels: {enabled: true, style: {fontSize: `${12 + yAxis}px`}},
                    data: [{x: 0, y: 10}],
                })),
            },
        };
        expect(() => validateData(data, registry)).not.toThrow();
    },
);
