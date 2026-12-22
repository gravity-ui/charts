import React from 'react';

import {expect, test} from '@playwright/experimental-ct-react';
import {median} from 'd3-array';

import {ChartTestStory} from '../../playwright/components/ChartTestStory';
import {
    lineBasicData,
    lineGradientData,
    lineNullModeConnectLinearXData,
    lineNullModeSkipLinearXData,
    lineNullModeZeroLinearXData,
    lineTwoYAxisData,
} from '../__stories__/__data__';
import type {ChartData, LineSeries} from '../types';

import {generateSeriesData} from './__data__/utils';
import {ChartInteractionTestStory} from './components/ChartInteractionTestStory';
import {
    dragElementByCalculatedPosition,
    getAttachedLocator,
    getLocator,
    getLocatorBoundingBox,
} from './utils';

test.describe('Line series', () => {
    test.beforeEach(async ({page}) => {
        // Cancel test with error when an uncaught exception happens within the page
        page.on('pageerror', (exception) => {
            throw exception;
        });
    });

    test('Basic @webkit', async ({mount}) => {
        const component = await mount(<ChartTestStory data={lineBasicData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Gradient', async ({mount}) => {
        const component = await mount(<ChartTestStory data={lineGradientData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Gradient hover marker uses the color at its position', async ({mount, page}) => {
        const data: ChartData = {
            legend: {enabled: false},
            tooltip: {enabled: false},
            series: {
                data: [
                    {
                        type: 'line',
                        name: 'Gradient line',
                        color: {
                            type: 'linear-gradient',
                            angle: 90,
                            stops: [
                                {offset: 0, color: '#ff0000'},
                                {offset: 1, color: '#0000ff'},
                            ],
                        },
                        data: [
                            {x: 0, y: 0},
                            {x: 5, y: 5},
                            {x: 10, y: 10},
                        ],
                    },
                ],
            },
        };
        const component = await mount(<ChartTestStory data={data} />);
        const line = component.locator('.gcharts-line > path');
        const normalStroke = await line.getAttribute('stroke');
        const lineBox = await getLocatorBoundingBox(line);

        await page.mouse.move(lineBox.x + lineBox.width / 2, lineBox.y + lineBox.height / 2);

        await expect(component.locator('.gcharts-marker__symbol')).toHaveAttribute(
            'fill',
            'rgb(128, 0, 128)',
        );
        expect(await line.getAttribute('stroke')).not.toBe(normalStroke);
    });

    test('Logarithmic Y axis', async ({mount}) => {
        const data: ChartData = {
            yAxis: [
                {
                    type: 'logarithmic',
                },
            ],
            series: {
                data: [
                    {
                        type: 'line',
                        name: 'Line series',
                        data: [
                            {x: 10, y: 10},
                            {x: 20, y: 50},
                            {x: 30, y: 90},
                        ],
                    },
                ],
            },
        };

        const component = await mount(<ChartTestStory data={data} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('The second Y-axis', async ({mount}) => {
        const component = await mount(<ChartTestStory data={lineTwoYAxisData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Vertical line tooltip', async ({mount, page}) => {
        const data: ChartData = {
            series: {
                data: [
                    {
                        type: 'line',
                        name: 'Line series',
                        data: [
                            {x: 10, y: 10},
                            {x: 10, y: 50},
                        ],
                    },
                ],
            },
        };

        const component = await mount(<ChartTestStory data={data} />);
        const line = component.locator('.gcharts-line');
        const lineBox = await getLocatorBoundingBox(line);
        await page.mouse.move(Math.round(lineBox.x), Math.round(lineBox.y));

        await expect(component.locator('svg')).toHaveScreenshot();
        // 20 - reserved space for point with marker
        await page.mouse.move(Math.round(lineBox.x), Math.round(lineBox.y + lineBox.height - 20));
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('x null values, nullMode=connect', async ({mount}) => {
        const component = await mount(<ChartTestStory data={lineNullModeConnectLinearXData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('x null values, nullMode=skip', async ({mount}) => {
        const component = await mount(<ChartTestStory data={lineNullModeSkipLinearXData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('x null values, nullMode=zero', async ({mount}) => {
        const component = await mount(<ChartTestStory data={lineNullModeZeroLinearXData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Single point (with marker enabled)', async ({mount}) => {
        const chartData: ChartData = {
            series: {
                data: [
                    {
                        name: 'Series 1',
                        type: 'line',
                        data: [{y: 10, x: 10, marker: {states: {normal: {enabled: true}}}}],
                    },
                ],
            },
            yAxis: [{padding: {max: 0}}],
            xAxis: {padding: {max: 0}},
        };
        const component = await mount(<ChartTestStory data={chartData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Single point with startOnTick/endOnTick', async ({mount}) => {
        const chartData: ChartData = {
            series: {
                data: [
                    {
                        name: 'Series 1',
                        type: 'line',
                        data: [{y: 10, x: 10, marker: {states: {normal: {enabled: true}}}}],
                    },
                ],
            },
            yAxis: [{endOnTick: true, startOnTick: true}],
        };
        const component = await mount(<ChartTestStory data={chartData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test.describe('Data labels', () => {
        test('Positioning of extreme point dataLabels', async ({mount}) => {
            const chartData: ChartData = {
                series: {
                    data: [
                        {
                            name: '',
                            type: 'line',
                            data: [
                                {x: 0, y: 0, label: 'left-bottom'},
                                {y: 10, x: 0, label: 'left-top'},
                                {y: 10, x: 10, label: 'right-top'},
                                {y: 0, x: 10, label: 'right-bottom'},
                            ],
                            dataLabels: {enabled: true},
                        },
                    ],
                },
                yAxis: [{padding: {max: 0}}],
                xAxis: {padding: {max: 0}},
            };
            const component = await mount(<ChartTestStory data={chartData} />);
            await expect(component.locator('svg')).toHaveScreenshot();
        });

        test('Labels with escaped characters', async ({mount}) => {
            const chartData: ChartData = {
                series: {
                    data: [
                        {
                            name: '',
                            type: 'line',
                            data: [{x: 10, y: 10, label: '&gt;*'}],
                            dataLabels: {enabled: true},
                        },
                    ],
                },
                yAxis: [{padding: {max: 0}}],
                xAxis: {padding: {max: 0}},
            };
            const component = await mount(<ChartTestStory data={chartData} />);
            await expect(component.locator('svg')).toHaveScreenshot();
        });

        test('An empty string as label value', async ({mount}) => {
            const chartData: ChartData = {
                series: {
                    data: [
                        {
                            name: '',
                            type: 'line',
                            data: [
                                {x: 1, y: 1, label: ''},
                                {x: 2, y: 2, label: ''},
                                {x: 3, y: 3},
                            ],
                            dataLabels: {enabled: true},
                        },
                    ],
                },
            };
            const component = await mount(<ChartTestStory data={chartData} />);
            await expect(component.locator('svg')).toHaveScreenshot();
        });

        test('Html label position (center by default)', async ({mount}) => {
            const chartData: ChartData = {
                series: {
                    data: [
                        {
                            name: '',
                            type: 'line',
                            data: [
                                {x: 1, y: 1, label: '***'},
                                {x: 2, y: 2, label: '***'},
                                {x: 3, y: 3, label: '***'},
                            ],
                            dataLabels: {enabled: true, html: true},
                        },
                    ],
                },
            };
            const component = await mount(<ChartTestStory data={chartData} />);
            await expect(component.locator('svg')).toHaveScreenshot();
        });

        test('An empty string as label value (with defined format)', async ({mount}) => {
            const chartData: ChartData = {
                series: {
                    data: [
                        {
                            name: '',
                            type: 'line',
                            data: [
                                {x: 1, y: 1, label: ''},
                                {x: 2, y: 2, label: ''},
                                {x: 3, y: 3},
                            ],
                            dataLabels: {enabled: true, format: {type: 'number'}},
                        },
                    ],
                },
            };
            const component = await mount(<ChartTestStory data={chartData} />);
            await expect(component.locator('svg')).toHaveScreenshot();
        });

        test('Labels for out-of-bounds points are hidden when min/max set on axes', async ({
            mount,
        }) => {
            const yValues = [
                12, 18, 9, 25, 31, 22, 14, 28, 35, 20, 16, 40, 33, 27, 19, 38, 29, 44, 36, 42,
            ];
            const chartData: ChartData = {
                series: {
                    data: [
                        generateSeriesData({
                            type: 'line',
                            pointCount: 20,
                            generateY: (_x: number | string, i: number) => yValues[i],
                            overrides: {dataLabels: {enabled: true}},
                        }),
                    ],
                },
                xAxis: {type: 'linear', min: 4, max: 14},
                yAxis: [{min: 15, max: 35}],
            };
            const component = await mount(<ChartTestStory data={chartData} />);
            await expect(component.locator('svg')).toHaveScreenshot();
        });

        test('DataLabels visible with reversed datetime xAxis', async ({mount}) => {
            const DAY = 24 * 60 * 60 * 1000;
            const startMs = Date.UTC(2024, 0, 1);
            const chartData: ChartData = {
                series: {
                    data: [
                        {
                            name: 'Series',
                            type: 'line',
                            data: [
                                {x: startMs, y: 10, label: 'A'},
                                {x: startMs + DAY, y: 20, label: 'B'},
                                {x: startMs + 2 * DAY, y: 15, label: 'C'},
                            ],
                            dataLabels: {enabled: true},
                        },
                    ],
                },
                xAxis: {type: 'datetime', order: 'reverse'},
            };

            const component = await mount(<ChartTestStory data={chartData} />);

            const labels = component.locator('.gcharts-line__label');
            await expect(labels).toHaveCount(3);

            const count = await labels.count();
            for (let i = 0; i < count; i++) {
                const x = Number(await labels.nth(i).getAttribute('x'));
                expect(x).toBeGreaterThanOrEqual(0);
            }
        });

        test.describe('Placement', () => {
            const risingColor = '#4a90e2';
            const fallingColor = '#e0554a';
            const crossingSeries: LineSeries[] = [
                {
                    type: 'line',
                    name: 'Rising',
                    color: risingColor,
                    data: [
                        {x: 0, y: 30},
                        {x: 1, y: 35},
                        {x: 2, y: 40},
                        {x: 3, y: 45},
                        {x: 4, y: 50},
                    ],
                    dataLabels: {
                        enabled: true,
                        placement: 'auto',
                        style: {fontColor: risingColor},
                    },
                },
                {
                    type: 'line',
                    name: 'Falling',
                    color: fallingColor,
                    data: [
                        {x: 0, y: 50},
                        {x: 1, y: 45},
                        {x: 2, y: 40},
                        {x: 3, y: 35},
                        {x: 4, y: 30},
                    ],
                    dataLabels: {
                        enabled: true,
                        placement: 'auto',
                        style: {fontColor: fallingColor},
                    },
                },
            ];

            test('Two crossing series (auto)', async ({mount}) => {
                const chartData: ChartData = {
                    series: {data: crossingSeries},
                    yAxis: [{min: 10, max: 70}],
                    legend: {enabled: false},
                };
                const component = await mount(<ChartTestStory data={chartData} />);
                await expect(component.locator('svg')).toHaveScreenshot();
            });

            test('Fixed bottom position', async ({mount}) => {
                const chartData: ChartData = {
                    series: {
                        data: [
                            {
                                type: 'line',
                                name: 'Series',
                                color: risingColor,
                                data: [
                                    {x: 0, y: 10},
                                    {x: 1, y: 30},
                                    {x: 2, y: 20},
                                    {x: 3, y: 40},
                                ],
                                dataLabels: {
                                    enabled: true,
                                    placement: ['bottom'],
                                    style: {fontColor: risingColor},
                                },
                            },
                        ],
                    },
                    legend: {enabled: false},
                };
                const component = await mount(<ChartTestStory data={chartData} />);
                await expect(component.locator('svg')).toHaveScreenshot();
            });

            test('Fallback hide', async ({mount}) => {
                // Same data as the fixed bottom case, but positions that do not
                // fit cleanly hide the label instead of being shown at the first position
                const chartData: ChartData = {
                    series: {
                        data: [
                            {
                                type: 'line',
                                name: 'Series',
                                color: risingColor,
                                data: [
                                    {x: 0, y: 10},
                                    {x: 1, y: 30},
                                    {x: 2, y: 20},
                                    {x: 3, y: 40},
                                ],
                                dataLabels: {
                                    enabled: true,
                                    placement: ['bottom'],
                                    placementFallback: 'hide',
                                    style: {fontColor: risingColor},
                                },
                            },
                        ],
                    },
                    legend: {enabled: false},
                };
                const component = await mount(<ChartTestStory data={chartData} />);
                await expect(component.locator('svg')).toHaveScreenshot();
            });

            test('Fallback show keeps labels visible on steep lines', async ({mount}) => {
                // Full-diagonal lines reject every candidate, so the labels
                // degrade to the first position (top) instead of disappearing
                const chartData: ChartData = {
                    series: {
                        data: crossingSeries.map((s) => ({
                            ...s,
                            data: s.data.map((d, i) => ({
                                ...d,
                                y: s.name === 'Rising' ? 10 + i * 15 : 70 - i * 15,
                            })),
                        })),
                    },
                    legend: {enabled: false},
                };
                const component = await mount(<ChartTestStory data={chartData} />);
                await expect(component.locator('svg')).toHaveScreenshot();
            });

            test('Html labels', async ({mount}) => {
                const chartData: ChartData = {
                    series: {
                        data: crossingSeries.map((s) => ({
                            ...s,
                            dataLabels: {...s.dataLabels, html: true},
                        })),
                    },
                    yAxis: [{min: 10, max: 70}],
                    legend: {enabled: false},
                };
                const component = await mount(<ChartTestStory data={chartData} />);
                await expect(component.locator('svg')).toHaveScreenshot();
            });

            test('Labels avoid lines of other series', async ({mount}) => {
                // The barrier line right above the labeled one blocks every "top"
                // candidate, so the labels have to go below their own line
                const chartData: ChartData = {
                    series: {
                        data: [
                            {
                                type: 'line',
                                name: 'Labeled',
                                color: risingColor,
                                data: new Array(5).fill(null).map((_, i) => ({x: i, y: 40})),
                                dataLabels: {
                                    enabled: true,
                                    placement: 'auto',
                                    style: {fontColor: risingColor},
                                },
                            },
                            {
                                type: 'line',
                                name: 'Barrier',
                                color: fallingColor,
                                data: new Array(5).fill(null).map((_, i) => ({x: i, y: 44})),
                            },
                        ],
                    },
                    yAxis: [{min: 0, max: 60}],
                    legend: {enabled: false},
                };
                const component = await mount(<ChartTestStory data={chartData} />);
                await expect(component.locator('svg')).toHaveScreenshot();
            });

            test('Labels follow an interpolated line', async ({mount}) => {
                // The cardinal curve bulges far away from the chords between the
                // points, so the labels have to avoid the curve, not the chords
                const chartData: ChartData = {
                    series: {
                        data: [
                            {
                                type: 'line',
                                name: 'Curve',
                                color: risingColor,
                                interpolation: {type: 'cardinal', tension: 0},
                                data: [
                                    {x: 0, y: 30},
                                    {x: 1, y: 30},
                                    {x: 2, y: 80},
                                    {x: 3, y: 30},
                                    {x: 4, y: 30},
                                ],
                                dataLabels: {
                                    enabled: true,
                                    placement: 'auto',
                                    style: {fontColor: risingColor},
                                },
                            },
                        ],
                    },
                    yAxis: [{min: 0, max: 100}],
                    legend: {enabled: false},
                };
                const component = await mount(<ChartTestStory data={chartData} />);
                await expect(component.locator('svg')).toHaveScreenshot();
            });
        });

        test('Overlapping html labels should not be displayed (by default)', async ({mount}) => {
            const longLabel = 'On seashore far a green oak towers ...';
            const chartData: ChartData = {
                series: {
                    data: [
                        {
                            name: '',
                            type: 'line',
                            data: [
                                {x: 1, y: 1, label: ''},
                                {x: 1.9, y: 2, label: longLabel},
                                {x: 2.1, y: 2, label: longLabel},
                                {x: 3, y: 3, label: ''},
                            ],
                            dataLabels: {enabled: true, html: true},
                        },
                    ],
                },
            };
            const component = await mount(<ChartTestStory data={chartData} />);
            await expect(component.locator('svg')).toHaveScreenshot();
        });
    });

    test('Basic split', async ({mount}) => {
        const chartData: ChartData = {
            series: {
                data: [
                    {
                        type: 'line',
                        name: 'Series 1',
                        data: [
                            {x: 1, y: 1},
                            {x: 2, y: 2},
                        ],
                        yAxis: 0,
                    },
                    {
                        type: 'line',
                        name: 'Series 2',
                        data: [
                            {x: 2, y: 1},
                            {x: 1, y: 2},
                        ],
                        yAxis: 1,
                    },
                ],
            },
            yAxis: [{plotIndex: 0}, {plotIndex: 1}],
            split: {
                enable: true,
                plots: [{}, {}],
                gap: 20,
            },
        };
        const component = await mount(<ChartTestStory data={chartData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('a smooth line can only be hit inside its own plot', async ({mount, page}) => {
        const data: ChartData = {
            chart: {events: {clickMode: 'plot'}},
            legend: {enabled: false},
            tooltip: {enabled: false},
            series: {
                data: [
                    {
                        type: 'line',
                        name: 'Upper plot',
                        interpolation: {type: 'cardinal'},
                        lineWidth: 4,
                        data: [0, 100, 100, 0].map((y, x) => ({x, y})),
                    },
                ],
            },
            yAxis: [{plotIndex: 0, min: 50, max: 100}, {plotIndex: 1}],
            split: {enable: true, plots: [{}, {}], gap: 0},
        };
        const component = await mount(<ChartInteractionTestStory data={data} />);
        const path = component.locator('.gcharts-line > path');
        await expect(path).toHaveAttribute('d', /C/);
        const positions = await path.evaluate((node) => {
            const line = node as SVGPathElement;
            const height = Number(line.closest('.gcharts-chart__content')?.getAttribute('height'));
            const matrix = line.getScreenCTM();
            const length = line.getTotalLength();
            const points = Array.from({length: 64}, (_, index) =>
                line.getPointAtLength((length * index) / 64),
            );
            const inside = points.find((point) => point.y > 10 && point.y < height / 2 - 10);
            const below = points.find(
                (point) => point.y > height / 2 + 10 && point.y < height - 10,
            );
            if (!matrix || !inside || !below) {
                throw new Error('Expected the curve to extend into the lower plot before clipping');
            }
            return {
                inside: new DOMPoint(inside.x, inside.y).matrixTransform(matrix).toJSON(),
                below: new DOMPoint(below.x, below.y).matrixTransform(matrix).toJSON(),
            };
        });

        const result = component.getByTestId('interaction-result');
        await page.mouse.click(positions.inside.x, positions.inside.y);
        await expect(component.getByTestId('interaction-count')).toHaveText('1');
        expect(JSON.parse((await result.textContent()) ?? '{}').targets).toHaveLength(1);
        await page.mouse.click(positions.below.x, positions.below.y);
        await expect(component.getByTestId('interaction-count')).toHaveText('2');
        expect(JSON.parse((await result.textContent()) ?? '{}').targets).toEqual([]);
    });

    test('Should redifine line styles for range slider', async ({mount}) => {
        const chartData: ChartData = {
            chart: {
                margin: {
                    left: 10,
                    right: 10,
                    bottom: 10,
                    top: 10,
                },
            },
            series: {
                data: [
                    {
                        type: 'line',
                        name: 'Series',
                        lineWidth: 3,
                        data: [
                            {x: 0, y: 10},
                            {x: 1, y: 15},
                            {x: 2, y: 12},
                        ],
                        rangeSlider: {
                            lineWidth: 1,
                        },
                    },
                ],
            },
            xAxis: {
                labels: {
                    enabled: false,
                },
                rangeSlider: {
                    enabled: true,
                },
            },
            yAxis: [
                {
                    labels: {
                        enabled: false,
                    },
                },
            ],
        };
        const component = await mount(<ChartTestStory data={chartData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Linejoin settings', async ({mount}) => {
        const chartData: ChartData = {
            series: {
                data: [
                    {
                        name: 'Round',
                        type: 'line',
                        data: [
                            {x: 0, y: 0},
                            {x: 0, y: 5},
                            {x: 5, y: 5},
                        ],
                        lineWidth: 10,
                        linejoin: 'round',
                    },
                    {
                        name: 'Bevel',
                        type: 'line',
                        data: [
                            {x: 2, y: 2},
                            {x: 2, y: 7},
                            {x: 7, y: 7},
                        ],
                        lineWidth: 10,
                        linejoin: 'bevel',
                    },
                    {
                        name: 'Miter',
                        type: 'line',
                        data: [
                            {x: 4, y: 4},
                            {x: 4, y: 9},
                            {x: 9, y: 9},
                        ],
                        lineWidth: 10,
                        linejoin: 'miter',
                    },
                    {
                        name: 'Unset',
                        type: 'line',
                        data: [
                            {x: 6, y: 6},
                            {x: 6, y: 11},
                            {x: 11, y: 11},
                        ],
                        lineWidth: 10,
                        linejoin: 'unset',
                    },
                ],
            },
            yAxis: [{min: -1, max: 12, visible: false}],
            xAxis: {min: -1, max: 12, visible: false},
        };
        const component = await mount(<ChartTestStory data={chartData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Interpolation settings', async ({mount}) => {
        const sharedData = [
            {x: 0, y: 10},
            {x: 1, y: 60},
            {x: 2, y: 20},
            {x: 3, y: 80},
            {x: 4, y: 30},
            {x: 5, y: 70},
            {x: 6, y: 40},
        ];
        const chartData: ChartData = {
            series: {
                data: [
                    {
                        name: 'Linear',
                        type: 'line',
                        data: sharedData,
                        lineWidth: 2,
                    },
                    {
                        name: 'Monotone',
                        type: 'line',
                        data: sharedData.map((d) => ({...d, y: (d.y as number) + 100})),
                        lineWidth: 2,
                        interpolation: {type: 'monotone'},
                    },
                    {
                        name: 'Cardinal',
                        type: 'line',
                        data: sharedData.map((d) => ({...d, y: (d.y as number) + 200})),
                        lineWidth: 2,
                        interpolation: {type: 'cardinal', tension: 0.5},
                    },
                ],
            },
            xAxis: {type: 'linear', min: -0.5, max: 6.5},
            yAxis: [{min: 0, max: 300, visible: false}],
            legend: {enabled: false},
        };
        const component = await mount(<ChartTestStory data={chartData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Cardinal overshoot fits the automatic Y bounds and survives X zoom', async ({
        mount,
        page,
    }) => {
        const component = await mount(
            <ChartTestStory
                data={{
                    chart: {margin: {top: 8, right: 12}, zoom: {enabled: true, type: 'x'}},
                    legend: {enabled: false},
                    series: {
                        data: [
                            {
                                type: 'line',
                                name: 'Value',
                                interpolation: {type: 'cardinal'},
                                lineWidth: 4,
                                marker: {enabled: true},
                                data: [0, 100, 100, 0].map((y, x) => ({x, y})),
                            },
                        ],
                    },
                    xAxis: {min: 0, max: 3, padding: {min: 0, max: 0}},
                    yAxis: [{padding: {min: 0, max: 'auto'}, startOnTick: false, endOnTick: false}],
                }}
                styles={{width: 480, height: 300}}
            />,
        );
        const path = component.locator('.gcharts-line > path');
        await expect(path).toHaveAttribute('d', /C/);
        const beforeZoom = await path.getAttribute('d');
        const strokeTop = await path.evaluate(
            (node) =>
                (node as SVGPathElement).getBBox().y -
                Number(node.getAttribute('stroke-width')) / 2,
        );
        expect(strokeTop).toBeGreaterThanOrEqual(-0.01);
        await expect(component.locator('svg')).toHaveScreenshot('cardinal-automatic-y-bounds.png');

        await dragElementByCalculatedPosition({
            component,
            page,
            selector: '.gcharts-chart__content .gcharts-brush .overlay',
            getDragOptions: ({boundingBox}) => {
                const y = boundingBox.y + boundingBox.height / 2;
                return {
                    from: [boundingBox.x + boundingBox.width * 0.42, y],
                    to: [boundingBox.x + boundingBox.width * 0.58, y],
                };
            },
        });
        await expect(component.locator('.gcharts-chart__reset-zoom-button')).toBeVisible();
        await expect(path).not.toHaveAttribute('d', beforeZoom ?? '');
        await expect(path).toHaveAttribute('d', /C/);
        await expect(
            component.locator('.gcharts-chart__content .gcharts-marker__symbol'),
        ).toHaveCount(0);
    });

    test('Hover marker appears on closest series', async ({mount, page}) => {
        const chartData: ChartData = {
            series: {
                data: [
                    {
                        type: 'line',
                        name: 'Bottom',
                        data: [
                            {x: 0, y: 20},
                            {x: 10, y: 20},
                        ],
                    },
                    {
                        type: 'line',
                        name: 'Top',
                        data: [
                            {x: 0, y: 80},
                            {x: 10, y: 80},
                        ],
                    },
                ],
            },
            legend: {enabled: false},
            tooltip: {enabled: false},
        };

        const component = await mount(<ChartTestStory data={chartData} />);
        const svg = component.locator('svg').first();
        const box = await svg.boundingBox();

        if (box) {
            // Hover at center x, ~70% down — between the two lines but closer to Bottom (y=20)
            await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.7);
        }

        await expect(svg).toHaveScreenshot();
    });

    test('Equals values with defined min/max', async ({mount}) => {
        const chartData: ChartData = {
            series: {
                data: [
                    {
                        name: 'Series 1',
                        type: 'line',
                        data: [
                            {x: 1, y: 0.9},
                            {x: 2, y: 0.9},
                        ],
                    },
                ],
            },
            yAxis: [
                {
                    min: 2,
                    max: 3,
                },
            ],
        };
        const component = await mount(<ChartTestStory data={chartData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Initial render should not degrade performance on large datasets @perf', async ({
        mount,
    }) => {
        test.setTimeout(120_000);

        const categories = new Array(10000).fill(null).map((_, i) => String(i));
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
                        type: 'line',
                        name: '',
                        data: items,
                        dataLabels: {enabled: true, format: {type: 'number'}},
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

        expect(median(widgetRenderTimes)).toBeLessThan(1100);
    });

    test('Markers should not degrade render performance on large datasets @perf', async ({
        mount,
    }) => {
        test.setTimeout(120_000);

        const pointCount = 25000;
        const data: ChartData = {
            series: {
                data: [
                    generateSeriesData({
                        type: 'line',
                        pointCount,
                        generateY: (_x, i) => Math.sin(i / 50) * 100 + 200,
                        overrides: {name: 'Series 1'},
                    }),
                    generateSeriesData({
                        type: 'line',
                        pointCount,
                        generateY: (_x, i) => Math.sin(i / 50) * 100 + 100,
                        overrides: {name: 'Series 2'},
                    }),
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
            const legendItem = component.getByText('Series 1');
            const seriesList = component.locator('.gcharts-line > path');

            await legendItem.click();
            await expect(seriesList).toHaveCount(1);

            await legendItem.click();
            await expect(seriesList).toHaveCount(2);

            await expect.poll(() => widgetRenderTime).toBeTruthy();
            widgetRenderTimes.push(widgetRenderTime);

            await component.unmount();
        }

        expect(median(widgetRenderTimes)).toBeLessThan(500);
    });

    test('Colored marker', async ({mount}) => {
        const chartData: ChartData = {
            series: {
                data: [
                    {
                        name: 'Series',
                        type: 'line',
                        data: [
                            {x: 0, y: 10},
                            {
                                x: 1,
                                y: 20,
                                marker: {
                                    color: '#e74c3c',
                                    states: {normal: {enabled: true}},
                                },
                            },
                            {x: 2, y: 30},
                        ],
                    },
                ],
            },
        };
        const component = await mount(<ChartTestStory data={chartData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test.describe('Annotations', () => {
        test('Basic placement', async ({mount}) => {
            const chartData: ChartData = {
                series: {
                    data: [
                        {
                            name: 'Series',
                            type: 'line',
                            data: [
                                {
                                    x: 0,
                                    y: 20,
                                    annotation: {label: {text: 'Right'}},
                                },
                                {x: 1, y: 25},
                                {
                                    x: 2,
                                    y: 15,
                                    annotation: {label: {text: 'Top'}},
                                },
                                {x: 3, y: 28},
                                {
                                    x: 4,
                                    y: 38,
                                    annotation: {label: {text: 'Bottom'}},
                                },
                                {x: 5, y: 25},
                                {
                                    x: 6,
                                    y: 20,
                                    annotation: {label: {text: 'Left'}},
                                },
                            ],
                        },
                    ],
                },
            };
            const component = await mount(<ChartTestStory data={chartData} />);
            await expect(component.locator('svg')).toHaveScreenshot();
        });

        test('Custom styles', async ({mount}) => {
            const chartData: ChartData = {
                series: {
                    data: [
                        {
                            name: 'Series',
                            type: 'line',
                            data: [
                                {x: 0, y: 10},
                                {
                                    x: 1,
                                    y: 25,
                                    annotation: {
                                        label: {
                                            text: 'Styled',
                                            style: {
                                                fontSize: '16px',
                                                fontWeight: 'bold',
                                                fontColor: '#ffffff',
                                            },
                                        },
                                        popup: {
                                            backgroundColor: '#e74c3c',
                                            borderRadius: 12,
                                            offset: 10,
                                            padding: [8, 16],
                                        },
                                    },
                                },
                                {x: 2, y: 15},
                            ],
                        },
                    ],
                },
            };
            const component = await mount(<ChartTestStory data={chartData} />);
            await expect(component.locator('svg')).toHaveScreenshot();
        });

        test('Annotation is not duplicated in range slider', async ({mount}) => {
            const chartData: ChartData = {
                series: {
                    data: [
                        {
                            name: 'Series',
                            type: 'line',
                            data: [
                                {x: 0, y: 10},
                                {x: 1, y: 20},
                                {
                                    x: 2,
                                    y: 30,
                                    annotation: {label: {text: 'Annotated'}},
                                },
                                {x: 3, y: 25},
                                {x: 4, y: 15},
                            ],
                        },
                    ],
                },
                xAxis: {
                    rangeSlider: {enabled: true, defaultRange: {size: 3}},
                },
            };
            const component = await mount(<ChartTestStory data={chartData} />);
            await expect(component.getByText('Annotated')).toHaveCount(1);
        });
    });

    test.describe('Out-of-range points', () => {
        test('a collapsed Y axis does not draw an out-of-range cardinal curve', async ({mount}) => {
            const component = await mount(
                <ChartTestStory
                    data={{
                        series: {
                            data: [
                                {
                                    type: 'line',
                                    name: 'Series',
                                    interpolation: {type: 'cardinal'},
                                    data: [0, 100, 100, 0].map((y, x) => ({x, y})),
                                },
                            ],
                        },
                        yAxis: [{min: 150, max: 150}],
                    }}
                />,
            );
            const path = component.locator('.gcharts-line > path');
            await expect(path).toBeAttached();
            expect(await path.getAttribute('d')).toBeNull();
        });

        test('empty path when axis.min is above all data', async ({mount}) => {
            const chartData: ChartData = {
                series: {
                    data: [
                        {
                            type: 'line',
                            name: 'Series',
                            data: [
                                {x: 1, y: -3},
                                {x: 2, y: -2},
                                {x: 3, y: -4},
                            ],
                        },
                    ],
                },
                yAxis: [{min: 0}],
            };

            const component = await mount(<ChartTestStory data={chartData} />);
            const linePath = await getAttachedLocator({
                component,
                selector: '.gcharts-line > path',
            });
            await expect(linePath).toHaveCount(1);
            const d = await linePath.getAttribute('d');
            expect(d).toBeNull();
        });

        test('empty path when axis.max is below all data', async ({mount}) => {
            const chartData: ChartData = {
                series: {
                    data: [
                        {
                            type: 'line',
                            name: 'Series',
                            data: [
                                {x: 1, y: 50},
                                {x: 2, y: 60},
                                {x: 3, y: 55},
                            ],
                        },
                    ],
                },
                yAxis: [{max: 0}],
            };

            const component = await mount(<ChartTestStory data={chartData} />);
            const linePath = await getAttachedLocator({
                component,
                selector: '.gcharts-line > path',
            });
            const d = await linePath.getAttribute('d');
            expect(d).toBeNull();
        });

        test('no hover marker when all points are out of range', async ({mount, page}) => {
            const chartData: ChartData = {
                series: {
                    data: [
                        {
                            type: 'line',
                            name: 'Series',
                            data: [
                                {x: 1, y: -3},
                                {x: 2, y: -2},
                                {x: 3, y: -4},
                            ],
                        },
                    ],
                },
                yAxis: [{min: 0}],
            };

            const component = await mount(<ChartTestStory data={chartData} />);
            const svg = await getLocator({component, selector: 'svg'});
            const box = await getLocatorBoundingBox(svg);
            await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
            const hoverMarkers = component.locator('.gcharts-marker__wrapper');
            await expect(hoverMarkers).toHaveCount(0);
        });

        test('anchor neighbors extend the visible cluster by one point on each side', async ({
            mount,
        }) => {
            const chartData: ChartData = {
                series: {
                    data: [
                        {
                            type: 'line',
                            name: 'Series',
                            data: [
                                {x: 1, y: -10},
                                {x: 2, y: -5},
                                {x: 3, y: 5},
                                {x: 4, y: 8},
                                {x: 5, y: 4},
                                {x: 6, y: -5},
                                {x: 7, y: -10},
                            ],
                        },
                    ],
                },
                yAxis: [{min: 0, max: 10}],
            };

            const component = await mount(<ChartTestStory data={chartData} />);
            const linePath = await getLocator({component, selector: '.gcharts-line > path'});
            const d = (await linePath.getAttribute('d')) ?? '';
            // 3 in-range + 2 anchor neighbors = 5 points = 1 M + 4 L commands.
            // Without anchors we'd get only 3 points (1 M + 2 L), so this catches
            // a regression where anchor logic stops preserving out-of-range
            // neighbors of visible points.
            const moveCount = (d.match(/M/g) ?? []).length;
            const lineCount = (d.match(/L/g) ?? []).length;
            expect(moveCount).toBe(1);
            expect(lineCount).toBe(4);
        });

        test('out-of-range gap between visible clusters splits the path', async ({mount}) => {
            const chartData: ChartData = {
                series: {
                    data: [
                        {
                            type: 'line',
                            name: 'Series',
                            data: [
                                {x: 1, y: 5},
                                {x: 2, y: -10},
                                {x: 3, y: -10},
                                {x: 4, y: -10},
                                {x: 5, y: 5},
                            ],
                        },
                    ],
                },
                yAxis: [{min: 0, max: 10}],
            };

            const component = await mount(<ChartTestStory data={chartData} />);
            const linePath = await getLocator({component, selector: '.gcharts-line > path'});
            const d = (await linePath.getAttribute('d')) ?? '';
            // Two in-range points at the edges, a wide out-of-range valley between them.
            // idx 0 is in-range, idx 1 is its anchor (kept). idx 2 has both neighbors
            // out-of-range → hiddenInLine. idx 3 is anchor of idx 4, idx 4 is in-range.
            // Defined sequence: [def, def, skip, def, def] → two separate subpaths.
            const moveCount = (d.match(/M/g) ?? []).length;
            expect(moveCount).toBe(2);
        });
    });

    test.describe('Tooltip', () => {
        test('uses the computed marker color when the point has no color override', async ({
            page,
            mount,
        }) => {
            const chartData: ChartData = {
                legend: {enabled: false},
                series: {
                    data: [
                        {
                            type: 'line',
                            name: 'Gradient line',
                            color: {
                                type: 'linear-gradient',
                                angle: 90,
                                stops: [
                                    {offset: 0, color: '#ff0000'},
                                    {offset: 1, color: '#0000ff'},
                                ],
                            },
                            data: [
                                {x: 1, y: 5},
                                {x: 2, y: 10},
                            ],
                        },
                    ],
                },
            };
            const component = await mount(<ChartTestStory data={chartData} />);
            const line = component.locator('.gcharts-line > path');
            const lineBox = await getLocatorBoundingBox(line);

            await page.mouse.move(
                Math.round(lineBox.x + lineBox.width),
                Math.round(lineBox.y + lineBox.height / 2),
            );

            const tooltip = page.locator('.gcharts-tooltip');
            await expect(tooltip).toBeVisible();
            await expect(tooltip).toHaveScreenshot();
        });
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
                            type: 'line',
                            name: 'Series 1',
                            data: [
                                {x: 1, y: 7},
                                {x: 2, y: 30, tooltip: {enabled: false}},
                            ],
                        },
                        {
                            type: 'line',
                            name: 'Series 2',
                            data: [
                                {x: 1, y: 5},
                                {x: 2, y: 20},
                            ],
                        },
                    ],
                },
            };
            const component = await mount(<ChartTestStory data={chartData} />);
            const line = component.locator('.gcharts-line').first();
            const lineBox = await getLocatorBoundingBox(line);
            await page.mouse.move(
                Math.round(lineBox.x + lineBox.width),
                Math.round(lineBox.y + lineBox.height / 2),
            );
            const rows = page.locator('.gcharts-tooltip__content-row');
            await expect(rows).toHaveCount(1);
            await expect(rows.first()).toContainText('Series 2');
        });
    });

    test.describe('Per-point dataLabels.enabled', () => {
        for (const placement of [undefined, 'auto'] as const) {
            test(`only the enabled point shows a label with ${placement ?? 'default'} placement`, async ({
                mount,
            }) => {
                const chartData: ChartData = {
                    series: {
                        data: [
                            {
                                type: 'line',
                                name: 'Sales',
                                dataLabels: {enabled: false, placement},
                                data: [
                                    {x: 0, y: 5},
                                    {x: 1, y: 3, dataLabels: {enabled: true}},
                                    {x: 2, y: 1},
                                ],
                            },
                        ],
                    },
                };
                const component = await mount(<ChartTestStory data={chartData} />);
                await expect(component.locator('.gcharts-line__label')).toHaveText(['3']);
            });
        }

        test('hidden point in one series omits only that label', async ({mount}) => {
            const chartData: ChartData = {
                series: {
                    data: [
                        {
                            type: 'line',
                            name: 'Series 1',
                            data: [
                                {x: 1, y: 7},
                                {x: 2, y: 30, dataLabels: {enabled: false}},
                                {x: 3, y: 12},
                            ],
                            dataLabels: {enabled: true},
                        },
                    ],
                },
            };
            const component = await mount(<ChartTestStory data={chartData} />);
            const labels = component.locator('.gcharts-line__label');
            await expect(labels).toHaveCount(2);
            const texts = await labels.allTextContents();
            expect(texts.slice().sort()).toEqual(['12', '7']);
        });
    });

    test('Overrided tooltip.rows.cells', async ({page, mount}) => {
        const chartData: ChartData = {
            series: {
                data: [
                    {
                        type: 'line',
                        name: 'Series 1',
                        data: [
                            {x: 1, y: 7, custom: {icon: '🚀'}},
                            {x: 2, y: 30},
                            {x: 3, y: 12},
                        ],
                    },
                ],
            },
            tooltip: {
                rows: [
                    {
                        cells: [
                            {
                                id: 'icon',
                                source: 'data.custom.icon',
                                width: '16px',
                            },
                            {
                                id: 'name',
                                source: 'series.name',
                                align: 'start',
                            },
                            {
                                id: 'value',
                                source: 'data.y',
                            },
                        ],
                    },
                ],
            },
        };

        const component = await mount(<ChartTestStory data={chartData} />);

        const line = component.locator('.gcharts-line');
        const lineBox = await getLocatorBoundingBox(line);
        await page.mouse.move(Math.round(lineBox.x), Math.round(lineBox.y));

        const tooltip = page.locator('.gcharts-tooltip');
        await expect(tooltip).toHaveScreenshot();
    });
});
