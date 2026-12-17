/**
 * @jest-environment jsdom
 */
import React from 'react';

import {screen} from '@testing-library/react';

import {FORMAT_UNITS_BYTES} from '../../libs/format-number/presets';
import type {ChartData, ChartYAxis} from '../../types';
import {Chart} from '../index';

import {renderChart} from './utils';

function getData(args: {
    chart?: ChartData['chart'];
    yAxis?: ChartYAxis[];
    yMax?: number;
}): ChartData {
    const {chart, yAxis, yMax = 3_000_000} = args;

    return {
        series: {
            data: [
                {
                    type: 'line',
                    name: 'Series',
                    data: [
                        {x: 0, y: 0},
                        {x: 1, y: yMax},
                    ],
                },
            ],
        },
        yAxis,
        chart,
    };
}

// Testing Library collapses the no-break spaces of Russian digit groups into regular spaces.
const RU_GROUPED = '1 000K';

const LABEL_VALUE = 1234.56;
const EN_LABEL = '1,234.56';
const RU_LABEL = '1 234,56';

interface NumberDataLabels {
    enabled: true;
    format: {type: 'number'; lang?: string};
}

interface DataLabelsCase {
    name: string;
    getLabelsData: (dataLabels: NumberDataLabels) => ChartData;
    labels?: {en: string; ru: string};
}

// One series per data label formatting call site; radar labels show category names only.
const dataLabelsCases: DataLabelsCase[] = [
    {
        name: 'line',
        getLabelsData: (dataLabels) => ({
            series: {
                data: [
                    {
                        type: 'line',
                        name: 'Series',
                        dataLabels,
                        data: [
                            {x: 0, y: LABEL_VALUE},
                            {x: 1, y: 0},
                        ],
                    },
                ],
            },
        }),
    },
    {
        name: 'area',
        getLabelsData: (dataLabels) => ({
            series: {
                data: [
                    {
                        type: 'area',
                        name: 'Series',
                        dataLabels,
                        data: [
                            {x: 0, y: LABEL_VALUE},
                            {x: 1, y: 0},
                        ],
                    },
                ],
            },
        }),
    },
    {
        name: 'scatter',
        getLabelsData: (dataLabels) => ({
            series: {
                data: [
                    {
                        type: 'scatter',
                        name: 'Series',
                        dataLabels,
                        data: [
                            {x: 0, y: LABEL_VALUE},
                            {x: 1, y: 0},
                        ],
                    },
                ],
            },
        }),
    },
    {
        name: 'area-range',
        getLabelsData: (dataLabels) => ({
            series: {
                data: [
                    {
                        type: 'area-range',
                        name: 'Series',
                        dataLabels,
                        data: [
                            {x: 0, y0: LABEL_VALUE, y1: 2 * LABEL_VALUE},
                            {x: 1, y0: 0, y1: 1},
                        ],
                    },
                ],
            },
        }),
        labels: {en: '1,234.56 — 2,469.12', ru: '1 234,56 — 2 469,12'},
    },
    {
        name: 'bar-x',
        getLabelsData: (dataLabels) => ({
            series: {
                data: [{type: 'bar-x', name: 'Series', dataLabels, data: [{x: 0, y: LABEL_VALUE}]}],
            },
        }),
    },
    {
        // The X axis is fitted to the outside label, measured before the shapes are prepared.
        name: 'bar-y',
        getLabelsData: (dataLabels) => ({
            series: {
                data: [{type: 'bar-y', name: 'Series', dataLabels, data: [{x: LABEL_VALUE, y: 0}]}],
            },
        }),
    },
    {
        name: 'waterfall',
        getLabelsData: (dataLabels) => ({
            series: {
                data: [
                    {
                        type: 'waterfall',
                        name: 'Series',
                        dataLabels,
                        data: [{x: 'A', y: LABEL_VALUE}],
                    },
                ],
            },
            xAxis: {type: 'category', categories: ['A']},
        }),
    },
    {
        name: 'x-range',
        getLabelsData: (dataLabels) => ({
            series: {
                data: [
                    {
                        type: 'x-range',
                        name: 'Series',
                        dataLabels,
                        data: [{x0: 0, x1: 100, y: 0, label: LABEL_VALUE}],
                    },
                ],
            },
            yAxis: [{type: 'category', categories: ['A']}],
        }),
    },
    {
        name: 'heatmap',
        getLabelsData: (dataLabels) => ({
            series: {
                data: [
                    {
                        type: 'heatmap',
                        name: 'Series',
                        dataLabels,
                        data: [{x: 0, y: 0, value: LABEL_VALUE}],
                    },
                ],
            },
            xAxis: {type: 'category', categories: ['A']},
            yAxis: [{type: 'category', categories: ['B']}],
        }),
    },
    {
        name: 'pie',
        getLabelsData: (dataLabels) => ({
            series: {
                data: [{type: 'pie', dataLabels, data: [{name: 'A', value: LABEL_VALUE}]}],
            },
        }),
    },
    {
        name: 'funnel',
        getLabelsData: (dataLabels) => ({
            series: {
                data: [
                    {
                        type: 'funnel',
                        name: 'Series',
                        dataLabels,
                        data: [{name: 'A', value: LABEL_VALUE}],
                    },
                ],
            },
        }),
    },
];

describe('Chart number format', () => {
    beforeEach(() => {
        // Axis ticks are laid out only when text has a measurable size.
        jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
            measureText: (text: string) => ({
                width: text.length * 6,
                fontBoundingBoxAscent: 10,
                fontBoundingBoxDescent: 2,
                actualBoundingBoxLeft: 0,
                actualBoundingBoxRight: text.length * 6,
            }),
        } as unknown as CanvasRenderingContext2D);
    });

    afterEach(() => {
        jest.restoreAllMocks();
        document.body.innerHTML = '';
    });

    // The X axis shows the decimal separator, the Y axis digit groups with the default units.
    test.each([
        {
            name: 'Russian by default',
            chart: undefined,
            labels: ['0,5', RU_GROUPED],
            absent: ['0.5', '1,000K'],
        },
        {
            name: 'the chart language',
            chart: {numberFormat: {lang: 'en'}},
            labels: ['0.5', '1,000K'],
            absent: ['0,5', RU_GROUPED],
        },
    ])('formats axis tick labels in $name', async ({chart, labels, absent}) => {
        renderChart(<Chart data={getData({chart})} />);

        expect(await screen.findByText(labels[0])).toBeDefined();
        for (const label of labels) {
            expect(screen.getByText(label)).toBeDefined();
        }
        for (const label of absent) {
            expect(screen.queryByText(label)).toBeNull();
        }
    });

    test('keeps the language of the axis number format over the chart language', async () => {
        renderChart(
            <Chart
                data={getData({
                    chart: {numberFormat: {lang: 'en'}},
                    yAxis: [{labels: {numberFormat: {lang: 'ru'}}}],
                })}
            />,
        );

        expect(await screen.findByText(RU_GROUPED)).toBeDefined();
        expect(screen.queryByText('1,000K')).toBeNull();
        // The X axis has no format of its own and follows the chart.
        expect(screen.getByText('0.5')).toBeDefined();
    });

    test.each([
        {name: 'Russian by default', chart: undefined, label: '1,5 КБ', other: '1.5 KB'},
        {
            name: 'the chart language',
            chart: {numberFormat: {lang: 'en'}},
            label: '1.5 KB',
            other: '1,5 КБ',
        },
    ])('resolves localized axis postfixes in $name', async ({chart, label, other}) => {
        renderChart(
            <Chart
                data={getData({
                    chart,
                    yAxis: [{labels: {numberFormat: {units: FORMAT_UNITS_BYTES, precision: 1}}}],
                    yMax: 4096,
                })}
            />,
        );

        expect(await screen.findByText(label)).toBeDefined();
        expect(screen.queryByText(other)).toBeNull();
    });

    describe('data labels', () => {
        test.each(dataLabelsCases)(
            'formats $name data labels in the chart language',
            async ({getLabelsData, labels = {en: EN_LABEL, ru: RU_LABEL}}) => {
                const data: ChartData = {
                    ...getLabelsData({enabled: true, format: {type: 'number'}}),
                    chart: {numberFormat: {lang: 'en'}},
                };
                const config = JSON.stringify(data);
                renderChart(<Chart data={data} />);

                expect((await screen.findAllByText(labels.en)).length).toBeGreaterThan(0);
                expect(screen.queryAllByText(labels.ru)).toHaveLength(0);
                expect(JSON.stringify(data)).toBe(config);
            },
        );

        test.each(dataLabelsCases)(
            'formats $name data labels in Russian without the option',
            async ({getLabelsData, labels = {en: EN_LABEL, ru: RU_LABEL}}) => {
                renderChart(
                    <Chart data={getLabelsData({enabled: true, format: {type: 'number'}})} />,
                );

                expect((await screen.findAllByText(labels.ru)).length).toBeGreaterThan(0);
                expect(screen.queryAllByText(labels.en)).toHaveLength(0);
            },
        );

        test.each(dataLabelsCases)(
            'keeps the language of the $name data labels format over the chart language',
            async ({getLabelsData, labels = {en: EN_LABEL, ru: RU_LABEL}}) => {
                const data: ChartData = {
                    ...getLabelsData({enabled: true, format: {type: 'number', lang: 'ru'}}),
                    chart: {numberFormat: {lang: 'en'}},
                };
                renderChart(<Chart data={data} />);

                expect((await screen.findAllByText(labels.ru)).length).toBeGreaterThan(0);
                expect(screen.queryAllByText(labels.en)).toHaveLength(0);
            },
        );

        test('formats stack labels from the series options in the chart language', async () => {
            renderChart(
                <Chart
                    data={{
                        series: {
                            data: [
                                {
                                    type: 'bar-x',
                                    name: 'A',
                                    stacking: 'normal',
                                    data: [{x: 0, y: 1000}],
                                },
                                {
                                    type: 'bar-x',
                                    name: 'B',
                                    stacking: 'normal',
                                    data: [{x: 0, y: 234.56}],
                                },
                            ],
                            options: {
                                'bar-x': {stackLabels: {enabled: true, format: {type: 'number'}}},
                            },
                        },
                        chart: {numberFormat: {lang: 'en'}},
                    }}
                />,
            );

            expect((await screen.findAllByText(EN_LABEL)).length).toBeGreaterThan(0);
            expect(screen.queryAllByText(RU_LABEL)).toHaveLength(0);
        });

        test('formats scatter cluster labels in the chart language', async () => {
            renderChart(
                <Chart
                    data={{
                        series: {
                            data: [
                                {
                                    type: 'scatter',
                                    name: 'Series',
                                    cluster: {
                                        enabled: true,
                                        dataLabels: {format: {type: 'number', precision: 1}},
                                    },
                                    data: [
                                        {x: 0, y: 0},
                                        {x: 0.01, y: 0.01},
                                        {x: 10, y: 10},
                                    ],
                                },
                            ],
                        },
                        chart: {numberFormat: {lang: 'en'}},
                    }}
                />,
            );

            expect(await screen.findByText('2.0')).toBeDefined();
            expect(screen.queryByText('2,0')).toBeNull();
        });

        test('formats the labels of two charts in their own languages', async () => {
            const [{getLabelsData}] = dataLabelsCases;
            // Both charts share one format object.
            const dataLabels: NumberDataLabels = {enabled: true, format: {type: 'number'}};
            renderChart(
                <Chart
                    data={{...getLabelsData(dataLabels), chart: {numberFormat: {lang: 'en'}}}}
                />,
            );
            renderChart(<Chart data={getLabelsData(dataLabels)} />);

            expect(await screen.findAllByText(EN_LABEL)).toHaveLength(1);
            expect(await screen.findAllByText(RU_LABEL)).toHaveLength(1);
        });
    });
});
