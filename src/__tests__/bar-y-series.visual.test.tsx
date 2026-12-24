import React from 'react';

import {expect, test} from '@playwright/experimental-ct-react';
import {median} from 'd3-array';
import cloneDeep from 'es-toolkit/compat/cloneDeep';
import set from 'es-toolkit/compat/set';

import {ChartTestStory} from '../../playwright/components/ChartTestStory';
import {
    barYBasicData,
    barYContinuousLegendData,
    barYGroupedColumnsData,
    barYNullModeSkipCategoryYData,
    barYNullModeSkipLinearXData,
    barYNullModeZeroCategoryYData,
    barYNullModeZeroLinearXData,
    barYPlotLinesData,
    barYStakingNormalData,
} from '../__stories__/__data__';
import type {BarYSeries, BarYSeriesData, ChartData, ChartMargin} from '../types';

import {getLocatorBoundingBox, getOverlappingLabelPairs} from './utils';

const CHART_MARGIN: ChartMargin = {
    top: 20,
    left: 20,
    right: 20,
    bottom: 20,
};

const labelSelector = '.gcharts-stack-labels__label';

const stackLabelPriorityCases = [
    {
        name: 'SVG: total hides a positive segment label',
        html: false,
        sign: 1,
        totalAllowOverlap: false,
        segmentAllowOverlap: false,
    },
    {
        name: 'HTML: negative segment label may overlap the total',
        html: true,
        sign: -1,
        totalAllowOverlap: false,
        segmentAllowOverlap: true,
    },
    {
        name: 'SVG: negative segment label and totals may overlap',
        html: false,
        sign: -1,
        totalAllowOverlap: true,
        segmentAllowOverlap: true,
    },
    {
        name: 'HTML: total hides a negative segment label even when totals may overlap',
        html: true,
        sign: -1,
        totalAllowOverlap: true,
        segmentAllowOverlap: false,
    },
];

const crossLayerLabelCases = [
    {name: 'SVG bar label, bars prepared first', html: false, barLast: true},
    {name: 'HTML bar label, bars prepared first', html: true, barLast: true},
    {name: 'SVG bar label, line prepared first', html: false, barLast: false},
    {name: 'HTML bar label, line prepared first', html: true, barLast: false},
];

test.describe('Bar-y series', () => {
    test('Basic', async ({mount}) => {
        const component = await mount(<ChartTestStory data={barYBasicData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Basic with reverse order on Y-axis (categories)', async ({mount}) => {
        const chartData: ChartData = {
            series: {
                data: [
                    {
                        type: 'bar-y',
                        name: 'Series 1',
                        data: [
                            {y: 0, x: 10},
                            {y: 1, x: 5},
                        ],
                    },
                ],
            },
            yAxis: [
                {
                    categories: ['1', '2'],
                    type: 'category',
                    order: 'reverse',
                },
            ],
        };
        const component = await mount(<ChartTestStory data={chartData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Basic with reverse order on Y-axis (linear)', async ({mount}) => {
        const chartData: ChartData = {
            series: {
                data: [
                    {
                        type: 'bar-y',
                        name: 'Series 1',
                        data: [
                            {y: 1, x: 10},
                            {y: 2, x: 5},
                        ],
                    },
                ],
            },
            yAxis: [
                {
                    order: 'reverse',
                },
            ],
        };
        const component = await mount(<ChartTestStory data={chartData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Basic with reverse order on X-axis', async ({mount}) => {
        const component = await mount(
            <ChartTestStory
                data={{
                    ...barYBasicData,
                    xAxis: {
                        ...barYBasicData.xAxis,
                        order: 'reverse',
                    },
                }}
            />,
        );
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Percent stack with labels on a reversed X-axis', async ({mount}) => {
        const data: ChartData = {
            xAxis: {order: 'reverse'},
            yAxis: [{type: 'category', categories: ['A']}],
            legend: {enabled: true},
            series: {
                data: [
                    {name: 'First (20%)', x: 1},
                    {name: 'Second (80%)', x: 4},
                ].map(({name, x}) => ({
                    type: 'bar-y',
                    name,
                    stacking: 'percent',
                    data: [{x, y: 'A'}],
                    dataLabels: {enabled: true},
                })),
            },
        };
        const component = await mount(
            <ChartTestStory data={data} styles={{width: 400, height: 220}} />,
        );
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Rounded ends of percent stacks on a reversed X-axis', async ({mount}) => {
        const data: ChartData = {
            xAxis: {order: 'reverse'},
            yAxis: [{type: 'category', categories: ['A']}],
            legend: {enabled: false},
            series: {
                options: {
                    'bar-y': {borderRadius: 12, borderWidth: 3, borderColor: '#283593'},
                },
                data: [1, 3].map((x) => ({
                    type: 'bar-y',
                    name: String(x),
                    stacking: 'percent',
                    data: [{x, y: 'A'}],
                })),
            },
        };
        const component = await mount(<ChartTestStory data={data} styles={{height: 120}} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Basic with reverse order on X-axis and maxPadding', async ({mount}) => {
        const component = await mount(
            <ChartTestStory
                data={{
                    ...barYBasicData,
                    xAxis: {
                        ...barYBasicData.xAxis,
                        order: 'reverse',
                        padding: {max: '50%'},
                    },
                }}
            />,
        );
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('With X-axis plot lines', async ({mount}) => {
        const component = await mount(<ChartTestStory data={barYPlotLinesData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Y-axis datetime', async ({mount}) => {
        const data: ChartData = {
            chart: {
                margin: CHART_MARGIN,
            },
            series: {
                data: [
                    {
                        type: 'bar-y',
                        name: 'Series 1',
                        data: [
                            {y: 1704067200000, x: 100},
                            {y: 1706745600000, x: 150},
                            {y: 1709251200000, x: 50},
                            {y: 1711929600000, x: 200},
                            {y: 1714521600000, x: 75},
                            {y: 1717200000000, x: 125},
                        ],
                    },
                ],
            },
            xAxis: {
                labels: {enabled: false},
            },
            yAxis: [
                {
                    type: 'datetime',
                    labels: {enabled: false},
                },
            ],
        };
        const component = await mount(<ChartTestStory data={data} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Y-axis linear', async ({mount}) => {
        const data: ChartData = {
            chart: {
                margin: CHART_MARGIN,
            },
            series: {
                data: [
                    {
                        type: 'bar-y',
                        name: 'Series 1',
                        data: [
                            {y: 2020, x: 100},
                            {y: 2021, x: 150},
                            {y: 2022, x: 50},
                            {y: 2023, x: 200},
                            {y: 2024, x: 75},
                            {y: 2025, x: 125},
                        ],
                    },
                ],
            },
            xAxis: {
                labels: {enabled: false},
            },
            yAxis: [
                {
                    type: 'linear',
                    labels: {enabled: false},
                },
            ],
        };
        const component = await mount(<ChartTestStory data={data} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Y-axis linear - with data holes', async ({mount}) => {
        const data: ChartData = {
            chart: {
                margin: CHART_MARGIN,
            },
            series: {
                data: [
                    {
                        type: 'bar-y',
                        name: 'Series 1',
                        data: [
                            {y: 1, x: 1},
                            {y: 2, x: 2},
                            {y: 10, x: 10},
                        ],
                    },
                ],
            },
            yAxis: [
                {
                    type: 'linear',
                },
            ],
        };
        const component = await mount(<ChartTestStory data={data} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Y-axis linear one data point', async ({mount}) => {
        const data: ChartData = {
            chart: {
                margin: CHART_MARGIN,
            },
            series: {
                data: [
                    {
                        type: 'bar-y',
                        name: 'Series 1',
                        data: [{y: 2020, x: 100}],
                    },
                ],
            },
            xAxis: {
                labels: {enabled: false},
            },
            yAxis: [
                {
                    type: 'linear',
                    labels: {enabled: false},
                },
            ],
        };
        const component = await mount(<ChartTestStory data={data} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Y-axis linear non-stacked series', async ({mount}) => {
        const data: ChartData = {
            chart: {
                margin: CHART_MARGIN,
            },
            legend: {
                enabled: false,
            },
            series: {
                data: [
                    {
                        type: 'bar-y',
                        name: 'Series 1',
                        data: [
                            {y: 2020, x: 100},
                            {y: 2021, x: 150},
                            {y: 2022, x: 50},
                            {y: 2023, x: 200},
                            {y: 2024, x: 75},
                            {y: 2025, x: 125},
                        ],
                    },
                    {
                        type: 'bar-y',
                        name: 'Series 2',
                        data: [
                            {y: 2020, x: 25},
                            {y: 2021, x: 175},
                            {y: 2022, x: 50},
                            {y: 2023, x: 15},
                            {y: 2024, x: 125},
                            {y: 2025, x: 100},
                        ],
                    },
                ],
            },
            xAxis: {
                labels: {enabled: false},
            },
            yAxis: [
                {
                    type: 'linear',
                    labels: {enabled: false},
                },
            ],
        };
        const component = await mount(<ChartTestStory data={data} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Y-axis linear normal-stacked series', async ({mount}) => {
        const data: ChartData = {
            chart: {
                margin: CHART_MARGIN,
            },
            legend: {
                enabled: false,
            },
            series: {
                data: [
                    {
                        type: 'bar-y',
                        name: 'Series 1',
                        stacking: 'normal',
                        data: [
                            {y: 2020, x: 100},
                            {y: 2021, x: 150},
                            {y: 2022, x: 50},
                            {y: 2023, x: 200},
                            {y: 2024, x: 75},
                            {y: 2025, x: 125},
                        ],
                    },
                    {
                        type: 'bar-y',
                        name: 'Series 2',
                        stacking: 'normal',
                        data: [
                            {y: 2020, x: 25},
                            {y: 2021, x: 175},
                            {y: 2022, x: 50},
                            {y: 2023, x: 15},
                            {y: 2024, x: 125},
                            {y: 2025, x: 100},
                        ],
                    },
                ],
            },
            xAxis: {
                labels: {enabled: false},
            },
            yAxis: [
                {
                    type: 'linear',
                    labels: {enabled: false},
                },
            ],
        };
        const component = await mount(<ChartTestStory data={data} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Y-axis linear normal-stacked & non-stacked series', async ({mount}) => {
        const data: ChartData = {
            chart: {
                margin: CHART_MARGIN,
            },
            legend: {
                enabled: false,
            },
            series: {
                data: [
                    {
                        type: 'bar-y',
                        name: 'Series 1',
                        stacking: 'normal',
                        data: [
                            {y: 2020, x: 100},
                            {y: 2021, x: 150},
                            {y: 2022, x: 50},
                            {y: 2023, x: 200},
                            {y: 2024, x: 75},
                            {y: 2025, x: 125},
                        ],
                    },
                    {
                        type: 'bar-y',
                        name: 'Series 2',
                        stacking: 'normal',
                        data: [
                            {y: 2020, x: 25},
                            {y: 2021, x: 175},
                            {y: 2022, x: 50},
                            {y: 2023, x: 15},
                            {y: 2024, x: 125},
                            {y: 2025, x: 100},
                        ],
                    },
                    {
                        type: 'bar-y',
                        name: 'Series 3',
                        data: [
                            {y: 2020, x: 50},
                            {y: 2021, x: 100},
                            {y: 2022, x: 50},
                            {y: 2023, x: 75},
                            {y: 2024, x: 150},
                            {y: 2025, x: 125},
                        ],
                    },
                ],
            },
            xAxis: {
                labels: {enabled: false},
            },
            yAxis: [
                {
                    type: 'linear',
                    labels: {enabled: false},
                },
            ],
        };
        const component = await mount(<ChartTestStory data={data} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Y-axis linear percent-stacked series', async ({mount}) => {
        const data: ChartData = {
            chart: {
                margin: CHART_MARGIN,
            },
            legend: {
                enabled: false,
            },
            series: {
                data: [
                    {
                        type: 'bar-y',
                        name: 'Series 1',
                        stacking: 'percent',
                        data: [
                            {y: 2020, x: 100},
                            {y: 2021, x: 150},
                            {y: 2022, x: 50},
                            {y: 2023, x: 200},
                            {y: 2024, x: 75},
                            {y: 2025, x: 125},
                        ],
                    },
                    {
                        type: 'bar-y',
                        name: 'Series 2',
                        stacking: 'percent',
                        data: [
                            {y: 2020, x: 25},
                            {y: 2021, x: 175},
                            {y: 2022, x: 50},
                            {y: 2023, x: 15},
                            {y: 2024, x: 125},
                            {y: 2025, x: 100},
                        ],
                    },
                ],
            },
            yAxis: [
                {
                    type: 'linear',
                    labels: {enabled: false},
                },
            ],
        };
        const component = await mount(<ChartTestStory data={data} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Y-axis linear with stackId & non-stacked series', async ({mount}) => {
        const data: ChartData = {
            chart: {
                margin: CHART_MARGIN,
            },
            legend: {
                enabled: false,
            },
            series: {
                data: [
                    {
                        type: 'bar-y',
                        name: 'Series 1',
                        stackId: '1',
                        data: [
                            {y: 2020, x: 100},
                            {y: 2021, x: 150},
                            {y: 2022, x: 50},
                            {y: 2023, x: 200},
                            {y: 2024, x: 75},
                            {y: 2025, x: 125},
                        ],
                    },
                    {
                        type: 'bar-y',
                        name: 'Series 2',
                        stackId: '1',
                        data: [
                            {y: 2020, x: 25},
                            {y: 2021, x: 175},
                            {y: 2022, x: 50},
                            {y: 2023, x: 15},
                            {y: 2024, x: 125},
                            {y: 2025, x: 100},
                        ],
                    },
                    {
                        type: 'bar-y',
                        name: 'Series 3',
                        data: [
                            {y: 2020, x: 50},
                            {y: 2021, x: 100},
                            {y: 2022, x: 50},
                            {y: 2023, x: 75},
                            {y: 2024, x: 150},
                            {y: 2025, x: 125},
                        ],
                    },
                ],
            },
            xAxis: {
                labels: {enabled: false},
            },
            yAxis: [
                {
                    type: 'linear',
                    labels: {enabled: false},
                },
            ],
        };
        const component = await mount(<ChartTestStory data={data} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Performance @perf', async ({mount}) => {
        test.setTimeout(120_000);

        const categories = new Array(3000).fill(null).map((_, i) => String(i));
        const items = categories.map((_category, i) => ({
            x: 10 * i,
            y: i,
        }));
        const data: ChartData = {
            yAxis: [
                {
                    type: 'category',
                    categories,
                },
            ],
            series: {
                data: [
                    {
                        type: 'bar-y',
                        name: '',
                        data: items,
                        dataLabels: {enabled: true},
                    },
                ],
            },
        };

        const widgetRenderTimes = [];
        for (let i = 0; i < 10; i++) {
            let widgetRenderTime: number | undefined;
            const handleRender = (renderTime?: number) => {
                widgetRenderTime = renderTime;
            };

            const component = await mount(
                <ChartTestStory
                    data={data}
                    styles={{height: 1000, width: 1000}}
                    onRender={handleRender}
                />,
            );
            await component.locator('svg').waitFor({state: 'visible'});
            await expect.poll(() => widgetRenderTime).toBeTruthy();
            widgetRenderTimes.push(widgetRenderTime);

            await component.unmount();
        }

        await expect(median(widgetRenderTimes)).toBeLessThan(1000);
    });

    test('Stacking normal', async ({mount}) => {
        const component = await mount(<ChartTestStory data={barYStakingNormalData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Stacking normal with zero y values', async ({mount}) => {
        const stacks = new Array(10).fill(null).map((_, index) => String(index));
        const chartData: ChartData = {
            title: {text: 'Chart title'},
            series: {
                data: stacks.map((stack, index) => {
                    return {
                        name: stack,
                        type: 'bar-y',
                        stacking: 'normal',
                        data: [
                            {
                                y: 0,
                                x: index === stacks.length - 1 ? 10 : 0,
                            },
                        ],
                    };
                }),
            },
            yAxis: [
                {
                    type: 'category',
                    categories: ['Category'],
                },
            ],
        };
        const component = await mount(<ChartTestStory data={chartData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Stacking small y values with and without stack gap', async ({mount}) => {
        const smallValuesSeriesData: BarYSeries[] = new Array(100).fill(null).map((_, index) => {
            return {
                name: String(index),
                type: 'bar-y',
                stacking: 'normal',
                data: [
                    {
                        y: 0,
                        x: 0.1,
                    },
                ],
            };
        });
        const chartData: ChartData = {
            series: {
                data: [
                    ...smallValuesSeriesData,
                    {
                        name: 'Series 1',
                        type: 'bar-y',
                        stacking: 'normal',
                        data: [
                            {
                                y: 0,
                                x: 50,
                            },
                        ],
                    },
                    {
                        name: 'Series 2',
                        type: 'bar-y',
                        stacking: 'normal',
                        data: [
                            {
                                y: 0,
                                x: 50,
                            },
                        ],
                    },
                ],

                options: {
                    'bar-y': {
                        stackGap: 2,
                    },
                },
            },
            yAxis: [
                {
                    type: 'category',
                    categories: ['Category'],
                },
            ],
        };
        const component = await mount(<ChartTestStory data={chartData} />);
        await expect(component.locator('svg')).toHaveScreenshot();

        await component.update(
            <ChartTestStory
                data={{
                    ...chartData,
                    series: {
                        ...chartData.series,
                        options: {
                            'bar-y': {
                                stackGap: 0,
                            },
                        },
                    },
                }}
            />,
        );
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Stacking (percent) small y-values with and without stack gap', async ({mount}) => {
        const smallValuesSeriesData: BarYSeries[] = new Array(100).fill(null).map((_, index) => {
            return {
                name: String(index),
                type: 'bar-y',
                stacking: 'normal',
                data: [
                    {
                        y: 0,
                        x: 0.1,
                    },
                ],
            };
        });
        const chartData: ChartData = {
            series: {
                data: [
                    ...smallValuesSeriesData,
                    {
                        name: 'Series 1',
                        type: 'bar-y',
                        stacking: 'normal',
                        data: [
                            {
                                y: 0,
                                x: 50,
                            },
                        ],
                    },
                    {
                        name: 'Series 2',
                        type: 'bar-y',
                        stacking: 'normal',
                        data: [
                            {
                                y: 0,
                                x: 50,
                            },
                        ],
                    },
                ],

                options: {
                    'bar-y': {
                        stackGap: 2,
                    },
                },
            },
            yAxis: [
                {
                    type: 'category',
                    categories: ['Category'],
                },
            ],
        };
        const component = await mount(<ChartTestStory data={chartData} />);
        await expect(component.locator('svg')).toHaveScreenshot();

        await component.update(
            <ChartTestStory
                data={{
                    ...chartData,
                    series: {
                        ...chartData.series,
                        options: {
                            'bar-y': {
                                stackGap: 0,
                            },
                        },
                    },
                }}
            />,
        );
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Border should be ignored for dense bars', async ({mount}) => {
        const seriesData: BarYSeriesData[] = new Array(1000).fill(null).map((_, index) => {
            return {
                y: index,
                x: index,
            };
        });
        const chartData: ChartData = {
            series: {
                data: [
                    {
                        name: 'Series 1',
                        type: 'bar-y',
                        stacking: 'normal',
                        data: seriesData,
                    },
                ],

                options: {
                    'bar-y': {
                        borderWidth: 1,
                    },
                },
            },
        };
        const component = await mount(<ChartTestStory data={chartData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test.describe('Data labels', () => {
        const basicSeries: BarYSeries = {
            name: 'Series 1',
            type: 'bar-y',
            data: new Array(100).fill(null).map((_, index) => {
                return {y: index, x: index};
            }),
        };

        test('Svg data labels', async ({mount}) => {
            const chartData: ChartData = {
                series: {
                    data: [
                        {
                            ...basicSeries,
                            dataLabels: {enabled: true},
                        },
                    ],
                },
                yAxis: [{padding: {max: 0}}],
            };
            const component = await mount(<ChartTestStory data={chartData} />);
            await expect(component.locator('svg')).toHaveScreenshot();
        });

        test('Html data labels', async ({mount}) => {
            const chartData: ChartData = {
                series: {
                    data: [
                        {
                            ...basicSeries,
                            dataLabels: {enabled: true, html: true},
                        },
                    ],
                },
                yAxis: [{padding: {max: 0}}],
            };
            const component = await mount(<ChartTestStory data={chartData} />);
            await expect(component.locator('svg')).toHaveScreenshot();
        });

        test('Only the necessary free space to the right of the bars is reserved for labels', async ({
            mount,
        }) => {
            const chartData: ChartData = {
                series: {
                    data: [
                        {
                            name: '',
                            type: 'bar-y',
                            dataLabels: {
                                enabled: true,
                            },
                            data: [
                                {
                                    y: 1,
                                    x: 9.999999999,
                                    label: 'A',
                                },
                            ],
                        },
                    ],
                },
                xAxis: {ticks: {interval: '50%'}},
            };
            const component = await mount(<ChartTestStory data={chartData} />);
            await expect(component.locator('svg')).toHaveScreenshot();
        });
    });

    test('The labels inside should move outward if there is insufficient space', async ({
        mount,
    }) => {
        const chartData: ChartData = {
            series: {
                data: [
                    {
                        name: 'Series 1',
                        type: 'bar-y',
                        stacking: 'normal',
                        data: [
                            {y: 1, x: 1, label: 'Data label: 1'},
                            {y: 2, x: 100, label: 'Data label: 100'},
                        ],
                        dataLabels: {enabled: true, placement: ['inside-center']},
                    },
                ],
            },
        };
        const component = await mount(<ChartTestStory data={chartData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('min-max-category', async ({mount}) => {
        const data = cloneDeep(barYStakingNormalData);
        set(data, 'yAxis[0].min', 5);
        set(data, 'yAxis[0].max', 10);
        const component = await mount(<ChartTestStory data={data} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test.describe('Tooltip', () => {
        test('Grouped series tooltip', async ({mount, page}) => {
            const component = await mount(<ChartTestStory data={barYGroupedColumnsData} />);

            const bar = component.locator('.gcharts-bar-y__segment').first();
            const barBox = await getLocatorBoundingBox(bar);
            await page.mouse.move(
                Math.round(barBox.x + barBox.width / 2),
                Math.round(barBox.y + barBox.height / 2),
            );
            await expect(component.locator('svg')).toHaveScreenshot();
        });

        test('Series with continuous legend', async ({mount, page}) => {
            const component = await mount(<ChartTestStory data={barYContinuousLegendData} />);

            const bar = component.locator('.gcharts-bar-y__segment').first();
            const barBox = await getLocatorBoundingBox(bar);
            await page.mouse.move(
                Math.round(barBox.x + barBox.width / 2),
                Math.round(barBox.y + barBox.height / 2),
            );
            await expect(component.locator('svg')).toHaveScreenshot();
        });

        test('Сorrect selection of the nearest bar', async ({mount, page}) => {
            const component = await mount(<ChartTestStory data={barYBasicData} />);

            const bar = component.locator('.gcharts-bar-y__segment').last();
            const barBox = await getLocatorBoundingBox(bar);
            await page.mouse.move(
                Math.round(barBox.x + 1),
                Math.round(barBox.y + barBox.height - 1),
            );
            await expect(component.locator('svg')).toHaveScreenshot();
        });

        test('No error when config update shrinks categories while cursor is over a bar', async ({
            mount,
            page,
        }) => {
            const initialData: ChartData = {
                series: {
                    data: [
                        {
                            type: 'bar-y',
                            name: 'Series 1',
                            data: [
                                {y: 0, x: 10},
                                {y: 1, x: 20},
                                {y: 2, x: 30},
                            ],
                        },
                    ],
                },
                yAxis: [{type: 'category', categories: ['a', 'b', 'c']}],
            };

            const errors: string[] = [];
            page.on('pageerror', (err) => errors.push(err.message));

            const component = await mount(<ChartTestStory data={initialData} />);

            const bar = component.locator('.gcharts-bar-y__segment').last();
            const barBox = await getLocatorBoundingBox(bar);
            await page.mouse.move(
                Math.round(barBox.x + barBox.width / 2),
                Math.round(barBox.y + barBox.height / 2),
            );

            // Shrink categories so that the hovered point's index (2) is out of bounds
            await component.update(
                <ChartTestStory
                    data={{
                        ...initialData,
                        yAxis: [{type: 'category', categories: ['x']}],
                    }}
                />,
            );

            // Wait for the async axis recomputation to settle and trigger a re-render
            // of the tooltip with the new (shorter) categories array.
            // The bug causes "non-existing category value" to be thrown at that point.
            await expect(component.locator('svg')).toBeVisible();
            expect(errors.filter((e) => e.includes('non-existing category'))).toHaveLength(0);
        });
    });

    test.describe('Null modes', () => {
        test.describe('Linear X-axis', () => {
            test('nullMode=skip', async ({mount}) => {
                const data = cloneDeep(barYNullModeSkipLinearXData);
                const component = await mount(<ChartTestStory data={data} />);
                await expect(component.locator('svg')).toHaveScreenshot();
            });

            test('nullMode=zero', async ({mount}) => {
                const data = cloneDeep(barYNullModeZeroLinearXData);
                const component = await mount(<ChartTestStory data={data} />);
                await expect(component.locator('svg')).toHaveScreenshot();
            });
        });

        test.describe('Category Y-axis', () => {
            test('nullMode=skip', async ({mount}) => {
                const component = await mount(
                    <ChartTestStory data={barYNullModeSkipCategoryYData} />,
                );
                await expect(component.locator('svg')).toHaveScreenshot();
            });

            test('nullMode=zero', async ({mount}) => {
                const component = await mount(
                    <ChartTestStory data={barYNullModeZeroCategoryYData} />,
                );
                await expect(component.locator('svg')).toHaveScreenshot();
            });
        });
    });

    test('negative-values', async ({mount}) => {
        const data: ChartData = {
            series: {
                data: [
                    {
                        data: [
                            {x: -1, y: 0},
                            {x: -2, y: 1},
                            {x: -3, y: 2},
                        ],
                        type: 'bar-y',
                        stacking: 'normal',
                        name: 'Series 1',
                    },
                ],
            },
            yAxis: [
                {
                    type: 'category',
                    categories: ['Category 1', 'Category 2', 'Category 3'],
                },
            ],
        };
        const component = await mount(<ChartTestStory data={data} styles={{width: 600}} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('negative-values-with-border', async ({mount}) => {
        const data: ChartData = {
            series: {
                data: [
                    {
                        data: [
                            {x: -1, y: 0},
                            {x: -2, y: 1},
                            {x: -3, y: 2},
                        ],
                        type: 'bar-y',
                        stacking: 'normal',
                        name: 'Series 1',
                        borderWidth: 2,
                        borderColor: 'green',
                    },
                ],
            },
            yAxis: [
                {
                    type: 'category',
                    categories: ['Category 1', 'Category 2', 'Category 3'],
                },
            ],
        };
        const component = await mount(<ChartTestStory data={data} styles={{width: 600}} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Logarithmic X-axis', async ({mount}) => {
        const chartData: ChartData = {
            series: {
                data: [
                    {
                        type: 'bar-y',
                        name: 'Series 1',
                        data: [
                            {y: 0, x: 100},
                            {y: 1, x: 5},
                        ],
                    },
                ],
            },
            xAxis: {type: 'logarithmic'},
            yAxis: [
                {
                    categories: ['A', 'B'],
                    type: 'category',
                },
            ],
        };
        const component = await mount(<ChartTestStory data={chartData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Stacking positive and negative values', async ({mount}) => {
        const chartData: ChartData = {
            series: {
                data: [
                    {
                        name: 'Positive 1',
                        type: 'bar-y',
                        stacking: 'normal',
                        data: [
                            {
                                x: 5,
                                y: 1,
                            },
                        ],
                    },
                    {
                        name: 'Positive 2',
                        type: 'bar-y',
                        stacking: 'normal',
                        data: [
                            {
                                x: 5,
                                y: 1,
                            },
                        ],
                    },
                    {
                        name: 'Negative 1',
                        type: 'bar-y',
                        stacking: 'normal',
                        data: [
                            {
                                x: -5,
                                y: 1,
                            },
                        ],
                    },
                    {
                        name: 'Negative 2',
                        type: 'bar-y',
                        stacking: 'normal',
                        data: [
                            {
                                x: -5,
                                y: 1,
                            },
                        ],
                    },
                ],
            },
        };

        const component = await mount(<ChartTestStory data={chartData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test.describe('Per-point tooltip.enabled', () => {
        test('hidden point in one series leaves only the other in the tooltip', async ({
            page,
            mount,
        }) => {
            const chartData: ChartData = {
                series: {
                    data: [
                        {
                            type: 'bar-y',
                            name: 'Series 1',
                            data: [
                                {x: 7, y: 1},
                                {x: 30, y: 2, tooltip: {enabled: false}},
                            ],
                        },
                        {
                            type: 'bar-y',
                            name: 'Series 2',
                            data: [
                                {x: 5, y: 1},
                                {x: 20, y: 2},
                            ],
                        },
                    ],
                },
            };
            const component = await mount(<ChartTestStory data={chartData} />);
            const bars = component.locator('.gcharts-bar-y__segment');
            const targetBar = bars.last();
            const position = await getLocatorBoundingBox(targetBar);
            await page.mouse.move(
                Math.round(position.x + position.width / 2),
                Math.round(position.y + position.height / 2),
            );
            const rows = page.locator('.gcharts-tooltip__content-row');
            await expect(rows).toHaveCount(1);
            await expect(rows.first()).toContainText('Series 2');
        });
    });

    test('Empty string category value should be displayed', async ({mount}) => {
        const chartData: ChartData = {
            series: {
                data: [
                    {
                        type: 'bar-y',
                        name: 'Series 1',
                        data: [
                            {y: 0, x: 100},
                            {y: 1, x: 150},
                            {y: 2, x: 50},
                        ],
                    },
                ],
            },
            yAxis: [
                {
                    type: 'category',
                    categories: ['', 'Category 2', 'Category 3'],
                },
            ],
        };
        const component = await mount(<ChartTestStory data={chartData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test.describe('Per-point dataLabels.enabled', () => {
        test('reserves padding for a label enabled only on a point', async ({mount}) => {
            const chartData: ChartData = {
                xAxis: {padding: {max: 0}},
                yAxis: [{type: 'category', categories: ['A']}],
                series: {
                    data: [
                        {
                            type: 'bar-y',
                            name: 'Sales',
                            dataLabels: {enabled: false, padding: 24},
                            data: [{x: 100, y: 0, dataLabels: {enabled: true}}],
                        },
                    ],
                },
            };
            const component = await mount(<ChartTestStory data={chartData} />);
            const bar = await getLocatorBoundingBox(component.locator('.gcharts-bar-y__segment'));
            const label = await getLocatorBoundingBox(component.locator('.gcharts-bar-y__label'));
            expect(label.x - (bar.x + bar.width)).toBeCloseTo(24, 0);
        });

        test('hidden point in one series omits only that label', async ({mount}) => {
            const chartData: ChartData = {
                series: {
                    data: [
                        {
                            type: 'bar-y',
                            name: 'Series 1',
                            data: [
                                {x: 7, y: 1},
                                {x: 30, y: 2, dataLabels: {enabled: false}},
                                {x: 12, y: 3},
                            ],
                            dataLabels: {enabled: true},
                        },
                    ],
                },
            };
            const component = await mount(<ChartTestStory data={chartData} />);
            const labels = component.locator('.gcharts-bar-y__label');
            await expect(labels).toHaveCount(2);
            const texts = await labels.allTextContents();
            expect(texts.slice().sort()).toEqual(['12', '7']);
        });
    });

    test.describe('Opacity', () => {
        const type = 'bar-y' as const;
        for (const inactiveOpacity of [0.2, 0]) {
            test(`Defaults, overrides and state restoration (inactive opacity ${inactiveOpacity})`, async ({
                mount,
                page,
            }) => {
                const data: ChartData = {
                    series: {
                        data: [
                            {
                                type,
                                name: 'Plan',
                                color: '#90caf9',
                                opacity: 0.3,
                                borderWidth: 2,
                                borderColor: '#283593',
                                dataLabels: {enabled: true},
                                data: [
                                    {x: 10, y: 10},
                                    {x: 20, y: 20, opacity: 0.6},
                                    {x: 30, y: 30, opacity: 0},
                                ],
                            },
                            {
                                type,
                                name: 'Actual',
                                opacity: 0.8,
                                borderWidth: 2,
                                dataLabels: {enabled: true},
                                data: [{x: 40, y: 40}],
                            },
                            {
                                type,
                                name: 'Default',
                                borderWidth: 2,
                                dataLabels: {enabled: true},
                                data: [{x: 50, y: 50}],
                            },
                            {
                                type,
                                name: 'Null',
                                opacity: null,
                                borderWidth: 2,
                                dataLabels: {enabled: true},
                                data: [{x: 60, y: 60, opacity: null}],
                            },
                            {
                                type,
                                name: 'Transparent',
                                opacity: 0,
                                borderWidth: 2,
                                dataLabels: {enabled: true},
                                data: [{x: 70, y: 70}],
                            },
                        ],
                        options: {
                            [type]: {
                                opacity: 0.4,
                                states: {
                                    hover: {enabled: true, brightness: 0.5},
                                    inactive: {enabled: true, opacity: inactiveOpacity},
                                },
                            },
                        },
                    },
                    tooltip: {enabled: true},
                };
                const component = await mount(
                    <ChartTestStory data={data} styles={{width: 700, height: 320}} />,
                );
                const fills = component.locator(`.gcharts-${type}__segment`);
                const borders = component.locator(`.gcharts-${type}__segment-border`);
                const labels = component.locator(`.gcharts-${type}__label`);
                const expected = [0.3, 0.6, 0, 0.8, 0.4, 0.4, 0].map(String);
                async function expectNormalOpacity() {
                    await expect(fills).toHaveCount(7);
                    await expect(borders).toHaveCount(7);
                    await expect(labels).toHaveCount(7);
                    await expect
                        .poll(() =>
                            fills.evaluateAll((elements) =>
                                elements.map((element) => element.getAttribute('opacity')),
                            ),
                        )
                        .toEqual(expected);
                    await expect
                        .poll(() =>
                            borders.evaluateAll((elements) =>
                                elements.map((element) => element.getAttribute('opacity')),
                            ),
                        )
                        .toEqual(expected);
                    await expect
                        .poll(() =>
                            labels.evaluateAll((elements) =>
                                elements.map((element) => getComputedStyle(element).opacity),
                            ),
                        )
                        .toEqual(Array(7).fill('1'));
                }
                await expectNormalOpacity();
                // Tooltip data retains the raw point without inherited opacity.
                expect(
                    await fills
                        .first()
                        .evaluate(
                            (element) =>
                                (element as SVGElement & {__data__: {data: {opacity?: number}}})
                                    .__data__.data.opacity,
                        ),
                ).toBeUndefined();
                const box = await getLocatorBoundingBox(fills.nth(1));
                await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
                await expect(fills.nth(1)).not.toHaveAttribute('fill', '#90caf9');
                const hoveredExpected = [
                    ...expected.slice(0, 3),
                    ...(inactiveOpacity === 0
                        ? ['0', '0', '0', '0']
                        : ['0.16', '0.08', '0.08', '0']),
                ];
                await expect
                    .poll(() =>
                        fills.evaluateAll((elements) =>
                            elements.map((element) => getComputedStyle(element).opacity),
                        ),
                    )
                    .toEqual(hoveredExpected);
                await expect
                    .poll(() =>
                        borders.evaluateAll((elements) =>
                            elements.map((element) => getComputedStyle(element).opacity),
                        ),
                    )
                    .toEqual(hoveredExpected);
                expect(
                    await labels.evaluateAll(
                        (elements, opacity) =>
                            elements.every((element) => {
                                const {series} = (
                                    element as SVGElement & {__data__: {series: {name: string}}}
                                ).__data__;
                                return (
                                    getComputedStyle(element).opacity ===
                                    (series.name === 'Plan' ? '1' : String(opacity))
                                );
                            }),
                        inactiveOpacity,
                    ),
                ).toBe(true);
                await expect(borders.first()).toHaveAttribute('fill', '#283593');
                await page.mouse.move(0, 0);
                await expect(fills.nth(1)).toHaveAttribute('fill', '#90caf9');
                await expectNormalOpacity();
                const actualBox = await getLocatorBoundingBox(fills.nth(3));
                await page.mouse.move(
                    actualBox.x + actualBox.width / 2,
                    actualBox.y + actualBox.height / 2,
                );
                await expect(fills.first()).toHaveAttribute(
                    'opacity',
                    inactiveOpacity === 0 ? '0' : '0.06',
                );
                await expect(borders.first()).toHaveAttribute(
                    'opacity',
                    inactiveOpacity === 0 ? '0' : '0.06',
                );
                await page.mouse.move(0, 0);
                await expectNormalOpacity();
            });
        }
    });

    test.describe('Labels across layers', () => {
        for (const {name, html, barLast} of crossLayerLabelCases) {
            test(name, async ({mount}) => {
                const data: ChartData = {
                    legend: {enabled: false},
                    xAxis: {min: 0, max: 30},
                    yAxis: [{min: 0, max: 2}],
                    series: {
                        data: [
                            {
                                type: 'line',
                                name: 'Line',
                                data: [{x: 20, y: 1, label: 'LINE LABEL'}],
                                dataLabels: {
                                    enabled: true,
                                    allowOverlap: false,
                                    placement: ['right'],
                                    placementFallback: 'hide',
                                    padding: 8,
                                },
                            },
                            {
                                type: 'bar-y',
                                name: 'Bar',
                                data: [{x: 20, y: 1, label: 'BAR LABEL'}],
                                dataLabels: {enabled: true, html, allowOverlap: false, padding: 8},
                            },
                        ],
                    },
                };
                if (!barLast) data.series.data.reverse();

                const component = await mount(
                    <ChartTestStory data={data} styles={{width: 400, height: 200}} />,
                );
                const barLabel = component.getByText('BAR LABEL', {exact: true});
                const lineLabel = component.getByText('LINE LABEL', {exact: true});

                await expect(barLast ? barLabel : lineLabel).toBeVisible();
                await expect(barLast ? lineLabel : barLabel).toHaveCount(0);
            });
        }
    });

    test.describe('Stack label priority', () => {
        test('preserves allowed HTML labels when the total removes the last SVG label', async ({
            mount,
        }) => {
            const values = [20, 1, 1];
            const data: ChartData = {
                chart: {margin: {top: 0, right: 0, bottom: 0, left: 0}},
                legend: {enabled: false},
                xAxis: {visible: false, min: 0, max: 30},
                yAxis: [{visible: false, min: 0, max: 2}],
                series: {
                    data: values.map((value, index) => ({
                        type: 'bar-y',
                        name: String(index),
                        stacking: 'normal',
                        data: [
                            {x: value, y: 1, label: index === 0 ? 'SVG segment' : 'HTML segment'},
                        ],
                        dataLabels: {
                            enabled: true,
                            html: index > 0,
                            allowOverlap: index > 0,
                            padding: 5,
                        },
                    })),
                    options: {'bar-y': {stackLabels: {enabled: true}}},
                },
            };
            const component = await mount(
                <ChartTestStory data={data} styles={{width: 400, height: 200}} />,
            );
            const htmlLabels = component.getByText('HTML segment', {exact: true});

            await expect(component.locator(labelSelector)).toHaveText('22');
            await expect(component.getByText('SVG segment', {exact: true})).toHaveCount(0);
            await expect(htmlLabels).toHaveCount(2);
            await expect(htmlLabels.nth(0)).toBeVisible();
            await expect(htmlLabels.nth(1)).toBeVisible();
            expect(await getOverlappingLabelPairs(htmlLabels)).toHaveLength(1);
        });

        for (const {
            name,
            html,
            sign,
            totalAllowOverlap,
            segmentAllowOverlap,
        } of stackLabelPriorityCases) {
            test(name, async ({mount}) => {
                const data: ChartData = {
                    chart: {margin: {top: 0, right: 0, bottom: 0, left: 0}},
                    legend: {enabled: false},
                    xAxis: {visible: false, min: -30, max: 30},
                    yAxis: [{visible: false, min: 0, max: 2}],
                    series: {
                        data: [20, 1].map((value) => ({
                            type: 'bar-y',
                            name: String(value),
                            stacking: 'normal',
                            data: [
                                {
                                    x: sign * value,
                                    y: 1,
                                    label: 'segment',
                                },
                            ],
                            stackLabels: {enabled: true, allowOverlap: totalAllowOverlap},
                            dataLabels: {
                                enabled: value === 1,
                                html,
                                allowOverlap: segmentAllowOverlap,
                                placement: ['outside'],
                                padding: 5,
                            },
                        })),
                    },
                };
                const component = await mount(
                    <ChartTestStory data={data} styles={{width: 400, height: 200}} />,
                );
                const totalLabel = component.locator(labelSelector);
                const pointLabel = component.getByText('segment', {exact: true});

                await expect(totalLabel).toHaveText(String(sign * 21));
                await expect(pointLabel).toHaveCount(segmentAllowOverlap ? 1 : 0);
                if (segmentAllowOverlap) {
                    expect(await getOverlappingLabelPairs(totalLabel.or(pointLabel))).toHaveLength(
                        1,
                    );
                }
            });
        }

        test('recalculates label priority after resizing', async ({mount}) => {
            const data: ChartData = {
                chart: {margin: {top: 0, right: 0, bottom: 0, left: 0}},
                legend: {enabled: false},
                xAxis: {visible: false, min: 0, max: 30},
                yAxis: [{visible: false, min: 0, max: 2}],
                series: {
                    data: [20, 1].map((value) => ({
                        type: 'bar-y',
                        name: String(value),
                        stacking: 'normal',
                        data: [{x: value, y: 1, label: 'segment'}],
                        stackLabels: {enabled: true},
                        dataLabels: {
                            enabled: value === 1,
                            placement: ['outside'],
                            padding: 5,
                        },
                    })),
                },
            };
            const component = await mount(
                <ChartTestStory data={data} styles={{width: 400, height: 200}} />,
            );
            const totalLabel = component.locator(labelSelector);
            const pointLabel = component.getByText('segment', {exact: true});

            await expect(totalLabel).toHaveText('21');
            await expect(pointLabel).toHaveCount(0);
            const before = await getLocatorBoundingBox(totalLabel);

            await component.update(
                <ChartTestStory data={data} styles={{width: 240, height: 200}} />,
            );

            await expect
                .poll(async () => (await totalLabel.boundingBox())?.x)
                .toBeLessThan(before.x - 50);
            await expect(totalLabel).toHaveText('21');
            await expect(pointLabel).toHaveCount(0);
        });
    });
});
