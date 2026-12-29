import {builtInSeriesRegistry as registry} from '~core/series/seriesRegistry';

import {validateData} from '../';
import type {ChartError} from '../../../libs';
import {CHART_ERROR_CODE} from '../../../libs';
import {getErrorsTranslate} from '../../i18n/__tests__/utils';
import {translateChartError} from '../../i18n/errors';
import type {ChartData, ChartLegend} from '../../types';
import {PIE_SERIES, XY_SERIES} from '../__mocks__';

function getValidGradient() {
    return {
        type: 'linear-gradient' as const,
        stops: [
            {offset: 0, color: '#fff'},
            {offset: 1, color: '#000'},
        ],
    };
}

describe('validation/validateData', () => {
    test('validates click delivery modes while preserving the omitted default', () => {
        const data: ChartData = {
            series: {data: [{type: 'pie', data: [{name: 'Series', value: 1}]}]},
        };
        for (const clickMode of [undefined, 'plot', 'tooltip'] as const) {
            expect(() =>
                validateData({...data, chart: {events: {clickMode}}}, registry),
            ).not.toThrow();
        }
        for (const clickMode of ['all', '', null, true, 1]) {
            expect(() =>
                validateData({...data, chart: {events: {clickMode}}} as ChartData, registry),
            ).toThrow(expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}));
        }
    });

    test('validates the chart formats and the number language', () => {
        const data: ChartData = {
            series: {data: [{type: 'pie', data: [{name: 'Series', value: 1}]}]},
        };
        for (const formats of [
            undefined,
            {},
            {number: {}},
            {number: {lang: 'en'}},
            {number: {lang: 'ru'}},
            {number: {lang: 'xx'}},
        ]) {
            expect(() => validateData({...data, formats}, registry)).not.toThrow();
        }
        for (const [formats, message] of [
            ['en', 'formats must be an object'],
            [null, 'formats must be an object'],
            [['en'], 'formats must be an object'],
            [{number: 'en'}, 'formats.number must be an object'],
            [{number: null}, 'formats.number must be an object'],
            [{number: ['en']}, 'formats.number must be an object'],
            [{number: {lang: 1}}, 'formats.number.lang must be a string'],
            [{number: {lang: null}}, 'formats.number.lang must be a string'],
            [{number: {lang: ''}}, 'formats.number.lang must be a valid BCP 47 language tag'],
            [{number: {lang: 'en_US'}}, 'formats.number.lang must be a valid BCP 47 language tag'],
        ] as const) {
            expect(() =>
                validateData({...data, formats} as unknown as ChartData, registry),
            ).toThrow(expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA, message}));
        }
    });

    test('accepts nonnegative pixel row gaps and rejects invalid formats', () => {
        const data: ChartData = {
            series: {data: [{type: 'pie', data: [{name: 'Series', value: 1}]}]},
        };
        for (const rowGap of [undefined, 0, 4, '0px', '4.5px', '.5px']) {
            expect(() => validateData({...data, legend: {rowGap}}, registry)).not.toThrow();
        }
        // Strict decimal syntax is covered by parseLegendWidth's own tests.
        for (const value of [-1, NaN, Infinity, null, true, '4%', '4', 'auto', '-4px', '4px\n']) {
            expect(() =>
                validateData({...data, legend: {rowGap: value as ChartLegend['rowGap']}}, registry),
            ).toThrow(
                expect.objectContaining({
                    code: CHART_ERROR_CODE.INVALID_DATA,
                    message:
                        'legend.rowGap must be a finite, nonnegative number or decimal px string',
                }),
            );
        }
    });

    test.each([
        -10,
        -0.5,
        NaN,
        Infinity,
        -Infinity,
        '',
        '%',
        '25',
        'px',
        '.px',
        '25em',
        '25.px',
        '25.5.5px',
        '-25px',
        '-0px',
        ' 25px',
        '25px ',
        '25px\n',
        '1e2px',
        '23e5px',
        'NaNpx',
        'Infinitypx',
        `${'9'.repeat(400)}px`,
        '25px%',
        '25.%',
        '25.5.5%',
        '-25%',
        ' 25%',
        '25%\n',
        '25%\r',
        '25%\r\n',
        '25%\u2028',
        '25%\u2029',
        '1e2%',
        'NaN%',
        'Infinity%',
        `${'9'.repeat(400)}%`,
    ])('does not fail chart validation for invalid legend width %p', (width) => {
        for (const enabled of [true, false]) {
            const data: ChartData = {
                series: {data: [{type: 'pie', data: [{name: 'Series', value: 1}]}]},
                legend: {width, enabled},
            };
            expect(() => validateData(data, registry)).not.toThrow();
        }
    });

    test.each<ChartLegend['width']>([
        undefined,
        0,
        0.5,
        230,
        '0px',
        '.5px',
        '12.5px',
        '25px',
        '230px',
        '0%',
        '.5%',
        '12.5%',
        '150%',
    ])('accepts legend width %j', (width) => {
        const data: ChartData = {
            series: {data: [{type: 'pie', data: [{name: 'Series', value: 1}]}]},
            legend: {width},
        };
        expect(() => validateData(data, registry)).not.toThrow();
    });

    test.each<any>([undefined, null, {}, {series: {}}, {series: {data: []}}])(
        'validateData should throw an error in case of empty data (data: %j)',
        (data) => {
            let error: ChartError | null = null;

            try {
                validateData(data, registry);
            } catch (e) {
                error = e as ChartError;
            }

            expect(error?.code).toEqual(CHART_ERROR_CODE.NO_DATA);
        },
    );

    test.each<any>([
        {series: {data: [{data: [{x: 1, y: 1}]}]}},
        {series: {data: [{type: null, data: [{x: 1, y: 1}]}]}},
        {series: {data: [{type: {type: 'line'}, data: [{x: 1, y: 1}]}]}},
        {series: {data: [{type: 'invalid-type', data: [{x: 1, y: 1}]}]}},
    ])('validateData should throw an error in case of incorrect series type (data: %j)', (data) => {
        let error: ChartError | null = null;

        try {
            validateData(data, registry);
        } catch (e) {
            error = e as ChartError;
        }

        expect(error?.code).toEqual(CHART_ERROR_CODE.INVALID_DATA);
    });

    test.each<ChartData>([
        XY_SERIES.INVALID_CATEGORY_X,
        XY_SERIES.INVALID_CATEGORY_Y,
        XY_SERIES.INVALID_DATETIME_X,
        XY_SERIES.INVALID_DATETIME_Y,
        XY_SERIES.INVALID_LINEAR_X,
        XY_SERIES.INVALID_LINEAR_Y,
    ])(
        '[XY Series] validateData should throw an error in case of invalid data (data: %j)',
        (data) => {
            let error: ChartError | null = null;

            try {
                validateData(data, registry);
            } catch (e) {
                error = e as ChartError;
            }

            expect(error?.code).toEqual(CHART_ERROR_CODE.INVALID_DATA);
        },
    );

    describe.each(['bar-x', 'bar-y', 'area', 'line', 'scatter'] as const)(
        '%s logarithmic axes',
        (type) => {
            describe.each(['x', 'y', 'secondary-y'] as const)('%s', (axis) => {
                function createData(value: unknown): ChartData {
                    return {
                        xAxis: {
                            type: axis === 'x' ? 'logarithmic' : 'category',
                            categories: ['10'],
                        },
                        yAxis:
                            axis === 'secondary-y'
                                ? [{type: 'linear'}, {type: 'logarithmic'}]
                                : [
                                      {
                                          type: axis === 'y' ? 'logarithmic' : 'category',
                                          categories: ['10'],
                                      },
                                  ],
                        series: {
                            data: [
                                {
                                    type,
                                    name: 'Revenue',
                                    yAxis: axis === 'secondary-y' ? 1 : 0,
                                    data: [
                                        axis === 'x' ? {x: value, y: '10'} : {x: '10', y: value},
                                    ],
                                },
                            ],
                        },
                    } as unknown as ChartData;
                }

                test.each(['10', 'invalid', '', true, undefined, {}, []])(
                    'rejects nonnumeric value %j',
                    (value) => {
                        expect(() => validateData(createData(value), registry)).toThrow(
                            expect.objectContaining({
                                code: CHART_ERROR_CODE.INVALID_DATA,
                            }),
                        );
                    },
                );

                test.each([10, null])('accepts %j and preserves category strings', (value) => {
                    expect(() => validateData(createData(value), registry)).not.toThrow();
                });
            });
        },
    );

    describe.each(['en', 'ru'])('logarithmic validation in %s', (language) => {
        test.each(['x', 'y'] as const)('localizes the %s axis error', (axis) => {
            const data: ChartData = {
                xAxis: {type: 'logarithmic'},
                yAxis: [{type: 'logarithmic'}],
                series: {
                    data: [
                        {type: 'scatter', name: 'Revenue', data: [{x: 10, y: 20, [axis]: '10'}]},
                    ],
                },
            };

            let error: ChartError | null = null;

            try {
                validateData(data, registry);
            } catch (e) {
                error = e as ChartError;
            }

            expect(error).toMatchObject({
                code: CHART_ERROR_CODE.INVALID_DATA,
                messageKey: 'label_invalid-axis-logarithmic-data-point',
                messageParams: {key: axis, seriesName: 'Revenue'},
            });
            expect(translateChartError(error, getErrorsTranslate(language))).toMatchObject({
                code: CHART_ERROR_CODE.INVALID_DATA,
                message: expect.stringContaining(
                    language === 'ru'
                        ? 'оси с типом "logarithmic"'
                        : 'axis with type "logarithmic"',
                ),
            });
        });
    });

    describe.each(['x', 'y0', 'y1'] as const)('area-range logarithmic %s', (key) => {
        function createData(value: number | string | null): ChartData {
            return {
                xAxis: {type: 'logarithmic'},
                yAxis: [{type: 'linear'}, {type: 'logarithmic'}],
                series: {
                    data: [
                        {
                            type: 'area-range',
                            name: 'Range',
                            yAxis: 1,
                            data: [{x: 1, y0: 1, y1: 20, [key]: value}],
                        },
                    ],
                },
            };
        }

        test('rejects a numeric string', () => {
            expect(() => validateData(createData('10'), registry)).toThrow(
                expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
            );
        });

        test.each([10, null])('accepts %j', (value) => {
            expect(() => validateData(createData(value), registry)).not.toThrow();
        });
    });

    test.each<ChartData>([PIE_SERIES.INVALID_VALUE])(
        '[Pie Series] validateData should throw an error in case of invalid data (data: %j)',
        (data) => {
            let error: ChartError | null = null;

            try {
                validateData(data, registry);
            } catch (e) {
                error = e as ChartError;
            }

            expect(error?.code).toEqual(CHART_ERROR_CODE.INVALID_DATA);
        },
    );

    test.each([
        null,
        42,
        [],
        {...getValidGradient(), type: 'radial-gradient'},
        {...getValidGradient(), stops: []},
        {...getValidGradient(), stops: [null, {offset: 1, color: '#000'}]},
        {
            ...getValidGradient(),
            stops: [
                {offset: '0', color: '#fff'},
                {offset: 1, color: '#000'},
            ],
        },
        {
            ...getValidGradient(),
            stops: [
                {offset: 0, color: ''},
                {offset: 1, color: '#000'},
            ],
        },
        {
            ...getValidGradient(),
            stops: [
                {offset: 0, color: 'var(--series-color)'},
                {offset: 1, color: '#000'},
            ],
        },
        {
            ...getValidGradient(),
            stops: [
                {offset: 0.75, color: '#fff'},
                {offset: 0.25, color: '#000'},
            ],
        },
        {...getValidGradient(), angle: Number.POSITIVE_INFINITY},
    ])('validateData should reject an invalid series color (%j)', (color) => {
        const data = {
            series: {
                data: [{type: 'line', color, name: 'Series 1', data: [{x: 1, y: 1}]}],
            },
        } as unknown as ChartData;

        expect(() => validateData(data, registry)).toThrow(
            expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
        );
    });

    test('validateData should preserve the palette fallback for an empty series color', () => {
        const data: ChartData = {
            series: {
                data: [{type: 'line', color: '', name: 'Series 1', data: [{x: 1, y: 1}]}],
            },
        };

        expect(() => validateData(data, registry)).not.toThrow();
    });

    test('validateData should reject an invalid area fill color', () => {
        const data = {
            series: {
                data: [
                    {
                        type: 'area',
                        name: 'Series 1',
                        fillColor: {...getValidGradient(), stops: [{offset: 0, color: '#fff'}]},
                        data: [{x: 1, y: 1}],
                    },
                ],
            },
        } as unknown as ChartData;

        expect(() => validateData(data, registry)).toThrow(
            expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
        );
    });

    test.each(['false', null, 0])('rejects invalid funnel segment visibility %j', (visible) => {
        const data = [
            {name: 'Visit', value: 100},
            {name: 'Purchase', value: 27, visible},
        ];
        expect(() =>
            validateData({series: {data: [{type: 'funnel', data}]}} as ChartData, registry),
        ).toThrow(
            expect.objectContaining({
                code: CHART_ERROR_CODE.INVALID_DATA,
                message: 'funnel.data[1].visible must be a boolean',
            }),
        );
    });

    test('validateData should accept an area range series', () => {
        const data: ChartData = {
            series: {
                data: [
                    {
                        type: 'area-range',
                        name: 'Series 1',
                        data: [
                            {x: 1, y0: 2, y1: 5},
                            {x: 2, y0: null, y1: null},
                        ],
                    },
                ],
            },
        };

        expect(() => validateData(data, registry)).not.toThrow();
    });

    test('validateData should reject an area range with y0 greater than y1', () => {
        const data: ChartData = {
            series: {
                data: [
                    {
                        type: 'area-range',
                        name: 'Series 1',
                        data: [{x: 1, y0: 5, y1: 2}],
                    },
                ],
            },
        };

        expect(() => validateData(data, registry)).toThrow(
            expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
        );
    });

    test.each([
        {
            series: {
                data: [
                    {
                        type: 'area',
                        stacking: 'normal',
                        nullMode: 'connect',
                        data: [{x: 1, y: 1}],
                    },
                ],
            },
        },
        {
            series: {
                data: [
                    {
                        type: 'area',
                        stacking: 'percent',
                        nullMode: 'connect',
                        data: [{x: 1, y: 1}],
                    },
                ],
            },
        },
    ])(
        'validateData should throw an error when stacking area series use nullMode=connect (data: %j)',
        (data) => {
            let error: ChartError | null = null;

            try {
                validateData(data as ChartData, registry);
            } catch (e) {
                error = e as ChartError;
            }

            expect(error?.code).toEqual(CHART_ERROR_CODE.INVALID_DATA);
        },
    );

    test.each([
        {series: {data: [{type: 'area', stacking: 'notNormal', data: [{x: 1, y: 1}]}]}},
        {series: {data: [{type: 'bar-x', stacking: 'notNormal', data: [{x: 1, y: 1}]}]}},
        {series: {data: [{type: 'bar-y', stacking: 'notNormal', data: [{x: 1, y: 1}]}]}},
    ])(
        'validateData should throw an error in case of invalid stacking value (data: %j)',
        (data) => {
            let error: ChartError | null = null;

            try {
                validateData(data as ChartData, registry);
            } catch (e) {
                error = e as ChartError;
            }

            expect(error?.code).toEqual(CHART_ERROR_CODE.INVALID_DATA);
        },
    );

    test.each([
        {
            series: {
                data: [{type: 'area', name: 'Area', stacking: 'percent', data: [{x: 1, y: -1}]}],
            },
        },
        {
            series: {
                data: [{type: 'bar-x', name: 'Bar X', stacking: 'percent', data: [{x: 1, y: -1}]}],
            },
        },
        {
            series: {
                data: [{type: 'bar-y', name: 'Bar Y', stacking: 'percent', data: [{x: -1, y: 1}]}],
            },
        },
    ])('validateData should reject negative percent-stacking values (data: %j)', (data) => {
        expect(() => validateData(data as ChartData, registry)).toThrow(
            expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
        );
    });

    describe.each(['area', 'bar-x', 'bar-y'] as const)('%s percent stacking', (type) => {
        test.each(['linear', 'datetime', 'logarithmic'] as const)(
            'rejects negative numeric strings on a %s value axis',
            (axisType) => {
                const data: ChartData = {
                    ...(type === 'bar-y' ? {xAxis: {type: axisType}} : {yAxis: [{type: axisType}]}),
                    series: {
                        data: [
                            {
                                type,
                                name: 'Negative',
                                stacking: 'percent',
                                data: [type === 'bar-y' ? {x: '-5', y: 1} : {x: 1, y: '-5'}],
                            },
                        ],
                    },
                };
                expect(() => validateData(data, registry)).toThrow(
                    expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
                );
            },
        );

        test('preserves category names that look like negative numbers', () => {
            const axis = {type: 'category' as const, categories: ['-5']};
            const data: ChartData = {
                ...(type === 'bar-y' ? {xAxis: axis} : {yAxis: [axis]}),
                series: {
                    data: [
                        {
                            type,
                            name: 'Category',
                            stacking: 'percent',
                            data: [type === 'bar-y' ? {x: '-5', y: 1} : {x: 1, y: '-5'}],
                        },
                    ],
                },
            };
            expect(() => validateData(data, registry)).not.toThrow();
        });
    });

    test('validateData should allow negative values for normal stacking', () => {
        const data: ChartData = {
            series: {
                data: [
                    {type: 'area', name: 'Area', stacking: 'normal', data: [{x: 1, y: -1}]},
                    {type: 'bar-x', name: 'Bar X', stacking: 'normal', data: [{x: 1, y: -1}]},
                    {type: 'bar-y', name: 'Bar Y', stacking: 'normal', data: [{x: -1, y: 1}]},
                ],
            },
        };

        expect(() => validateData(data, registry)).not.toThrow();
    });

    test.each([undefined, 'center', 'marker-edge', null, '', 'edge', false, 1, {}, []])(
        'validates line dataLabels.anchor: %j',
        (anchor) => {
            const data = {
                series: {
                    data: [
                        {
                            type: 'line',
                            name: 'Line',
                            data: [{x: 1, y: 1}],
                            dataLabels: {anchor},
                        },
                    ],
                },
            } as unknown as ChartData;
            if (anchor === undefined || anchor === 'center' || anchor === 'marker-edge') {
                expect(() => validateData(data, registry)).not.toThrow();
            } else {
                expect(() => validateData(data, registry)).toThrow(
                    expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
                );
            }
        },
    );

    test.each([
        null,
        {type: 'invalid'},
        {type: 'cardinal', tension: Number.NaN},
        {type: 'cardinal', tension: -0.1},
        {type: 'cardinal', tension: 1.1},
        {type: 'step', position: 'invalid'},
        {type: 'step', position: null},
        {type: 'step', position: 0},
        {type: 'step', position: {}},
    ])(
        'validateData should reject invalid line interpolation (interpolation: %j)',
        (interpolation) => {
            const data = {
                series: {
                    data: [{type: 'line', name: 'Series 1', interpolation, data: [{x: 1, y: 1}]}],
                },
            } as unknown as ChartData;

            expect(() => validateData(data, registry)).toThrow(
                expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
            );
        },
    );

    test.each([
        {type: 'linear'},
        {type: 'monotone'},
        {type: 'cardinal'},
        {type: 'cardinal', tension: 0},
        {type: 'cardinal', tension: 1},
        {type: 'step'},
        {type: 'step', position: 'middle'},
        {type: 'step', position: 'before'},
        {type: 'step', position: 'after'},
    ])(
        'validateData should accept valid line interpolation (interpolation: %j)',
        (interpolation) => {
            const data = {
                series: {
                    data: [{type: 'line', name: 'Series 1', interpolation, data: [{x: 1, y: 1}]}],
                },
            } as ChartData;

            expect(() => validateData(data, registry)).not.toThrow();
        },
    );

    test.each([
        {xAxis: {type: 'category', categories: ['A']}},
        {yAxis: [{type: 'category', categories: ['A']}]},
        {yAxis: [{type: 'datetime'}]},
        {yAxis: [{type: 'logarithmic'}]},
        {cluster: {layoutAlgorithm: {type: 'kmeans'}}},
        {cluster: {layoutAlgorithm: {gridSize: 0}}},
        {cluster: {layoutAlgorithm: {gridSize: '0%'}}},
        {cluster: {layoutAlgorithm: {gridSize: 'bad'}}},
        {cluster: {overlapMode: 'hide'}},
        {cluster: {minimumClusterSize: 1}},
        {cluster: {marker: {radius: 0}}},
        {cluster: {marker: {borderWidth: -1}}},
    ])('rejects unsupported scatter clustering options (%j)', (options) => {
        const data = {
            xAxis: {type: 'linear'},
            yAxis: [{type: 'linear'}],
            ...options,
            series: {
                data: [
                    {
                        type: 'scatter',
                        name: 'Series',
                        data: [{x: 1, y: 2}],
                        cluster: {enabled: true, ...options.cluster},
                    },
                ],
            },
        } as ChartData;

        expect(() => validateData(data, registry)).toThrow(
            expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
        );
    });

    test.each([
        {xAxis: {type: 'linear' as const}, yAxis: [{type: 'linear' as const}]},
        {xAxis: {type: 'datetime' as const}, yAxis: [{type: 'linear' as const}]},
    ])('accepts scatter clustering on supported axes (%j)', ({xAxis, yAxis}) => {
        const data: ChartData = {
            xAxis,
            yAxis,
            series: {
                data: [
                    {
                        type: 'scatter',
                        name: 'Series',
                        data: [{x: 1, y: 2}],
                        cluster: {
                            enabled: true,
                            layoutAlgorithm: {type: 'grid', gridSize: '25%'},
                            overlapMode: 'shift',
                        },
                    },
                ],
            },
        };
        expect(() => validateData(data, registry)).not.toThrow();
    });

    test('does not restrict existing scatter axes when clustering is disabled', () => {
        const data: ChartData = {
            xAxis: {type: 'category', categories: ['A']},
            series: {
                data: [
                    {
                        type: 'scatter',
                        name: 'Series',
                        data: [{x: 0, y: 2}],
                        cluster: {enabled: false},
                    },
                ],
            },
        };
        expect(() => validateData(data, registry)).not.toThrow();
    });

    test.each([
        [[{name: '1'} /* error */]],
        [[{name: '1'}, {name: '2', parentId: '1'} /* error */]],
        [
            [
                {name: '1', value: 1}, // error
                {name: '2', parentId: '1', value: 1},
            ],
        ],
        [
            [
                {name: '1'},
                {name: '2', parentId: '1', value: 1}, // error
                {name: '3', parentId: '2', value: 1},
                {name: '4', parentId: '2', value: 1},
            ],
        ],
    ])(
        '[Treemap Series] validateData should throw an error in case of invalid data (data: %j)',
        (data) => {
            let error: ChartError | null = null;

            try {
                validateData(
                    {
                        series: {
                            data: [
                                {
                                    type: 'treemap',
                                    data,
                                },
                            ] as ChartData['series']['data'],
                        },
                    },
                    registry,
                );
            } catch (e) {
                error = e as ChartError;
            }

            expect(error?.code).toEqual(CHART_ERROR_CODE.INVALID_DATA);
        },
    );

    test.each([5, -1, 0.5])('rejects missing Y axis %s and identifies the series', (yAxis) => {
        const data: ChartData = {
            yAxis: [{type: 'linear'}],
            series: {data: [{type: 'line', name: 'Revenue', yAxis, data: [{x: 1, y: 1}]}]},
        };
        let error: ChartError | null = null;

        try {
            validateData(data, registry);
        } catch (e) {
            error = e as ChartError;
        }

        expect(error?.code).toEqual(CHART_ERROR_CODE.INVALID_DATA);
        expect(error?.message).toContain(`"${yAxis}"`);
        expect(error?.message).toContain('"Revenue"');
    });

    test.each([undefined, 0])('uses the first Y axis for index %s', (yAxis) => {
        const data: ChartData = {
            yAxis: [{type: 'category', categories: ['Low', 'High']}],
            series: {data: [{type: 'line', name: 'Tier', yAxis, data: [{x: 1, y: 'High'}]}]},
        };
        expect(() => validateData(data, registry)).not.toThrow();
    });

    test.each([
        {
            series: {data: [{type: 'line', data: [{x: 1, y: 1}]}]},
            tooltip: {totals: {aggregation: 'unknown'}},
        },
        {
            series: {data: [{type: 'line', data: [{x: 1, y: 1}]}]},
            tooltip: {totals: {aggregation: 42}},
        },
    ])(
        'validateData should throw an error in case of invalid tooltip.totals.aggregation (data: %j)',
        (data) => {
            let error: ChartError | null = null;

            try {
                validateData(data as unknown as ChartData, registry);
            } catch (e) {
                error = e as ChartError;
            }

            expect(error?.code).toEqual(CHART_ERROR_CODE.INVALID_DATA);
        },
    );

    describe('Null value support', () => {
        test.each<ChartData>([
            {
                series: {
                    data: [
                        {
                            type: 'line',
                            name: 'Series 1',
                            data: [
                                {x: 1, y: null},
                                {x: 2, y: 3},
                            ],
                        },
                    ],
                },
            },
            {
                xAxis: {type: 'datetime'},
                series: {
                    data: [
                        {
                            type: 'line',
                            name: 'Series 1',
                            data: [
                                {x: 1234567890, y: null},
                                {x: 1234567900, y: 3},
                            ],
                        },
                    ],
                },
            },
            {
                series: {
                    data: [
                        {
                            type: 'area',
                            name: 'Series 1',
                            data: [
                                {x: 1, y: null},
                                {x: 2, y: 3},
                            ],
                        },
                    ],
                },
            },
            {
                series: {
                    data: [
                        {
                            type: 'bar-x',
                            name: 'Series 1',
                            data: [
                                {x: 1, y: null},
                                {x: 2, y: 3},
                            ],
                        },
                    ],
                },
            },
            {
                yAxis: [{categories: ['A', 'B'], type: 'category'}],
                series: {
                    data: [
                        {
                            type: 'bar-y',
                            name: 'Series 1',
                            data: [
                                {y: 'A', x: null},
                                {y: 'B', x: 3},
                            ],
                        },
                    ],
                },
            },
            {
                series: {
                    data: [
                        {
                            type: 'scatter',
                            name: 'Series 1',
                            data: [
                                {x: 1, y: null},
                                {x: null, y: 3},
                            ],
                        },
                    ],
                },
            },
        ])('[XY Series] validateData should accept null values for x and y (data: %j)', (data) => {
            expect(() => validateData(data, registry)).not.toThrow();
        });

        test.each([
            {
                xAxis: {type: 'datetime'},
                series: {
                    data: [
                        {
                            type: 'line',
                            name: 'Series 1',
                            data: [
                                {x: null, y: 100},
                                {x: 1234567900, y: 3},
                            ],
                        },
                    ],
                },
            },
            {
                xAxis: {type: 'datetime'},
                yAxis: [{type: 'datetime'}],
                series: {
                    data: [
                        {
                            type: 'line',
                            name: 'Series 1',
                            data: [
                                {x: 1234567890, y: null},
                                {x: 1234567900, y: 3},
                            ],
                        },
                    ],
                },
            },
            {
                xAxis: {type: 'datetime'},
                series: {
                    data: [
                        {
                            type: 'scatter',
                            name: 'Series 1',
                            data: [
                                {x: null, y: 100},
                                {x: 1234567900, y: 3},
                            ],
                        },
                    ],
                },
            },
        ])(
            '[Datetime Axis] validateData should throw error for nullable values (data: %j)',
            (data) => {
                let error: ChartError | null = null;

                try {
                    validateData(data as ChartData, registry);
                } catch (e) {
                    error = e as ChartError;
                }
                expect(error?.code).toEqual(CHART_ERROR_CODE.INVALID_DATA);
            },
        );
    });
});

test.each([0, -1, 1.5, NaN, Infinity])('rejects legend.itemMaxRowCount=%s', (itemMaxRowCount) => {
    expect(() =>
        validateData(
            {
                legend: {itemMaxRowCount},
                series: {data: [{type: 'line', name: 'A', data: [{x: 0, y: 1}]}]},
            },
            registry,
        ),
    ).toThrow('legend.itemMaxRowCount must be a positive integer');
});
