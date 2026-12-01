import React from 'react';

import {expect, test} from '@playwright/experimental-ct-react';

import WaterfallExample from '../../docs/examples/src/charts/series-types/waterfall';
import WaterfallHeaderTooltipExample from '../../docs/examples/src/charts/tooltip/waterfall-header';
import {ChartTestStory} from '../../playwright/components/ChartTestStory';
import {
    waterfallBasicData,
    waterfallNullModeSkipData,
    waterfallNullModeZeroData,
} from '../__stories__/__data__';
import type {ChartData, WaterfallSeriesData} from '../types';

import {getLocatorBoundingBox} from './utils';

test.describe('Waterfall series', () => {
    test('Basic', async ({mount}) => {
        const component = await mount(<ChartTestStory data={waterfallBasicData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Cumulative subtotals on both sides of zero', async ({mount}) => {
        const component = await mount(
            <div style={{width: 640, height: 320}}>
                <WaterfallExample />
            </div>,
        );
        const labels = component.locator('.gcharts-waterfall__label');
        await expect(labels).toHaveCount(6);
        await expect(component).toHaveScreenshot();

        const legend = component.locator('.gcharts-legend');
        const checkpoints = legend.getByRole('button', {name: 'Quarter end', exact: true});
        await checkpoints.click({modifiers: ['ControlOrMeta']});
        await expect(labels).toHaveCount(4);
        await expect(labels.filter({hasText: /^-20$/})).toBeVisible();
        await checkpoints.click({modifiers: ['ControlOrMeta']});
        await legend
            .getByRole('button', {name: 'Outflow', exact: true})
            .click({modifiers: ['ControlOrMeta']});
        await expect(labels.filter({hasText: /^100$/})).toHaveCount(3);
        await expect(labels.filter({hasText: /^110$/})).toBeVisible();
    });

    test('Subtotal tooltip and label overrides apply only to checkpoints', async ({
        mount,
        page,
    }) => {
        const points: WaterfallSeriesData[] = [
            {x: 'Sales', y: 100},
            {x: 'March', role: 'subtotal', y: 999, tooltip: {enabled: true}},
            {x: 'Refund', y: 10},
            {x: 'June', role: 'subtotal', color: '#365891', dataLabels: {enabled: false}},
        ];
        const component = await mount(
            <ChartTestStory
                data={{
                    xAxis: {type: 'category', categories: points.map((point) => String(point.x))},
                    legend: {enabled: true},
                    series: {
                        data: [
                            {
                                type: 'waterfall',
                                name: 'Cash',
                                data: points,
                                dataLabels: {enabled: false},
                                tooltip: {valueFormat: {type: 'number', prefix: '$'}},
                                subtotal: {
                                    name: 'Balance',
                                    legend: {enabled: false},
                                    color: '#6086c7',
                                    tooltip: {
                                        enabled: false,
                                        valueFormat: {type: 'number', precision: 2, lang: 'en'},
                                    },
                                    dataLabels: {
                                        enabled: true,
                                        format: {type: 'number', postfix: ' USD'},
                                    },
                                },
                            },
                        ],
                    },
                }}
            />,
        );
        const columns = component.locator('.gcharts-waterfall__segment');
        await expect(columns).toHaveCount(4);
        await expect(columns.nth(1)).toHaveAttribute('fill', '#6086c7');
        await expect(columns.last()).toHaveAttribute('fill', '#365891');
        await expect(component.locator('.gcharts-legend').getByText('Balance')).toHaveCount(0);
        await expect(component.locator('.gcharts-waterfall__label')).toHaveText(['100 USD']);

        const tooltip = page.locator('.gcharts-tooltip');
        await columns.nth(1).hover();
        await expect(tooltip.getByText('March', {exact: true})).toBeVisible();
        await expect(tooltip.getByRole('row')).toHaveCount(1);
        await expect(tooltip.getByRole('row', {name: 'Balance 100.00', exact: true})).toBeVisible();
        await columns.last().hover();
        await expect(tooltip).toBeHidden();
        await columns.nth(2).hover();
        await expect(tooltip.getByRole('row', {name: 'Subtotal $110', exact: true})).toBeVisible();
        await expect(tooltip.getByRole('row')).toHaveCount(2);
    });

    test('Labels stay on visible columns and shift at the edge by default', async ({mount}) => {
        const createData = (placement?: 'auto'): ChartData => ({
            xAxis: {type: 'linear', min: 0, max: 10},
            yAxis: [{min: 0, max: 40}],
            legend: {enabled: false},
            series: {
                data: [
                    {
                        type: 'waterfall',
                        name: 'Customers',
                        dataLabels: {
                            placement,
                            placementFallback: placement ? 'show' : 'hide',
                            allowOverlap: true,
                        },
                        data: [
                            {x: -100, y: 10, label: 'Hidden step'},
                            {x: -50, y: 0, label: 'Hidden zero'},
                            {x: 0, y: -10, label: 'Decrease'},
                            {x: 7, y: 0, label: placement ? 'Adaptive zero' : 'Visible zero'},
                        ],
                    },
                ],
            },
        });

        const component = await mount(<ChartTestStory data={createData()} />);
        const labels = component.locator('.gcharts-waterfall__label');
        await expect(labels).toHaveText(['Decrease', 'Visible zero']);
        const left = await labels
            .first()
            .evaluate((label) => (label as SVGGraphicsElement).getBBox().x);
        expect(left).toBeCloseTo(0, 0);

        await component.update(<ChartTestStory data={createData('auto')} />);
        await expect(labels).toHaveText(['Decrease', 'Adaptive zero']);
    });

    test('Adaptive labels move inside at both value ends and honor the fallback', async ({
        mount,
    }) => {
        const longLabel = 'Additional customers '.repeat(15).trim();
        const createData = (placementFallback?: 'hide'): ChartData => ({
            series: {
                data: [
                    {
                        type: 'waterfall',
                        name: 'Customers',
                        dataLabels: {placement: 'auto', placementFallback, allowOverlap: true},
                        data: [
                            {x: 'Gains', y: 40, label: '&#x41;&#x42;&#x43;&#x44;'},
                            {x: 'Losses', y: -80},
                            {x: 'Total', total: true},
                            {x: 'Additional', y: 10},
                            {x: 'Extended', y: 10, label: longLabel},
                        ],
                    },
                ],
            },
            xAxis: {
                type: 'category',
                categories: ['Gains', 'Losses', 'Total', 'Additional', 'Extended'],
            },
            yAxis: [{min: -40, max: 40}],
            legend: {enabled: false},
        });
        const styles = {width: 480, height: 240};
        const component = await mount(<ChartTestStory data={createData()} styles={styles} />);
        const labels = component.locator('.gcharts-waterfall__label');
        const bars = component.locator('.gcharts-waterfall__segment');
        await expect(labels).toHaveText(['ABCD', '-80', '-40', '10', longLabel]);
        for (let index = 0; index < 3; index++) {
            const bar = await getLocatorBoundingBox(bars.nth(index));
            const label = await getLocatorBoundingBox(labels.nth(index));
            const gap = index === 0 ? label.y - bar.y : bar.y + bar.height - label.y - label.height;
            expect(gap).toBeCloseTo(5, 0);
            expect(label.x + label.width / 2).toBeCloseTo(bar.x + bar.width / 2, 0);
        }
        const outside = await getLocatorBoundingBox(labels.nth(3));
        const bar = await getLocatorBoundingBox(bars.nth(3));
        expect(bar.y - outside.y - outside.height).toBeCloseTo(5, 0);

        await component.update(<ChartTestStory data={createData('hide')} styles={styles} />);
        await expect(labels).toHaveText(['ABCD', '-80', '-40', '10']);
    });

    test.describe('Connectors', () => {
        const points: WaterfallSeriesData[] = [
            {x: 'Income', y: 10},
            {x: 'Expense', y: -4},
            {x: 'Total', total: true},
        ];
        const createData = (enabled?: boolean): ChartData => ({
            series: {
                data: [
                    {
                        type: 'waterfall',
                        name: 'Balance',
                        data: points,
                        ...(enabled === undefined ? {} : {connectors: {enabled}}),
                    },
                ],
            },
            xAxis: {type: 'category', categories: points.map((point) => String(point.x))},
        });

        for (const enabled of [undefined, true, false]) {
            test(`enabled = ${String(enabled)}`, async ({mount}) => {
                const component = await mount(<ChartTestStory data={createData(enabled)} />);
                await expect(component.locator('.gcharts-waterfall__segment')).toHaveCount(
                    points.length,
                );
                await expect(component.locator('.gcharts-waterfall__connector')).toHaveCount(
                    enabled === false ? 0 : points.length - 1,
                );
            });
        }

        test('Uses the theme color for connectors', async ({mount}) => {
            const component = await mount(<ChartTestStory data={createData()} />);
            const stroke = 'rgb(12, 34, 56)';
            await component.evaluate((root, color) => {
                root.style.setProperty('--g-color-line-generic-active', color);
            }, stroke);
            await expect(component.locator('.gcharts-waterfall__connector').first()).toHaveCSS(
                'stroke',
                stroke,
            );
        });

        test('Toggle on chart updates', async ({mount}) => {
            const component = await mount(<ChartTestStory data={createData()} />);
            const connectors = component.locator('.gcharts-waterfall__connector');
            const bars = component.locator('.gcharts-waterfall__segment');
            await expect(connectors).toHaveCount(points.length - 1);

            for (const enabled of [false, true, false, undefined]) {
                await component.update(<ChartTestStory data={createData(enabled)} />);
                await expect(bars).toHaveCount(points.length);
                await expect(connectors).toHaveCount(enabled === false ? 0 : points.length - 1);
                if (enabled !== false) {
                    for (const connector of await connectors.all()) {
                        await expect(connector).toHaveAttribute('d', /.+/);
                    }
                }
            }
        });
    });

    test.describe('Zoom', () => {
        const points: WaterfallSeriesData[] = [
            {x: 'Opening', y: 100},
            {x: 'Expense', y: -20},
            {x: 'Total', total: true},
        ];
        const cases = [
            {type: 'x', yRange: [-30, 120], expenseIndex: 0},
            {type: 'y', yRange: [85, 110], expenseIndex: 1},
            {type: 'xy', yRange: [70, 95], expenseIndex: 0},
        ] as const;

        for (const {type, yRange, expenseIndex} of cases) {
            test(`${type} zoom preserves the running balance and clips visible columns`, async ({
                mount,
                page,
            }) => {
                const component = await mount(
                    <ChartTestStory
                        data={{
                            chart: {zoom: {enabled: true, type}},
                            legend: {enabled: false},
                            xAxis: {type: 'category', categories: ['Opening', 'Expense', 'Total']},
                            yAxis: [{type: 'linear', min: -30, max: 120}],
                            series: {
                                data: [
                                    {
                                        type: 'waterfall',
                                        name: 'Cash balance',
                                        data: points,
                                        dataLabels: {placement: 'auto', placementFallback: 'hide'},
                                    },
                                ],
                            },
                        }}
                        styles={{width: 600, height: 360}}
                    />,
                );
                const bars = component.locator('.gcharts-waterfall__segment');
                const overlay = component.locator('.gcharts-brush .overlay');
                await expect(bars).toHaveCount(3);
                const plot = await getLocatorBoundingBox(overlay);
                const [min, max] = yRange;
                const brushY = (value: number) => plot.y + (plot.height * (120 - value)) / 150;
                await page.mouse.move(
                    plot.x + plot.width * 0.45,
                    type === 'x' ? brushY(50) : brushY(max),
                );
                await page.mouse.down();
                await page.mouse.move(
                    plot.x + plot.width * 0.9,
                    type === 'x' ? brushY(50) : brushY(min),
                    {steps: 4},
                );
                await page.mouse.up();
                await expect(component.locator('.gcharts-chart__reset-zoom-button')).toBeVisible();
                await expect(bars).toHaveCount(2);

                const zoomedPlot = await getLocatorBoundingBox(overlay);
                const expectInterval = async (index: number, start: number, end: number) => {
                    const box = await getLocatorBoundingBox(bars.nth(index));
                    expect((box.y - zoomedPlot.y) / zoomedPlot.height).toBeCloseTo(
                        (max - Math.min(max, end)) / (max - min),
                        1,
                    );
                    expect((box.y + box.height - zoomedPlot.y) / zoomedPlot.height).toBeCloseTo(
                        (max - Math.max(min, start)) / (max - min),
                        1,
                    );
                    return box;
                };

                const expense = await expectInterval(expenseIndex, 80, 100);
                const expenseLabel = component
                    .locator('.gcharts-waterfall__label')
                    .filter({hasText: /^-20$/});
                await expect(expenseLabel).toBeVisible();
                const label = await getLocatorBoundingBox(expenseLabel);
                const expenseBottom = expense.y + expense.height;
                if (type === 'y') {
                    expect(label.y).toBeGreaterThan(expense.y);
                    expect(label.y + label.height).toBeLessThan(expenseBottom);
                } else {
                    expect(label.y).toBeGreaterThan(expenseBottom);
                }

                const connector = component.locator('.gcharts-waterfall__connector');
                await expect(connector).toHaveCount(1);
                const line = await connector.evaluate((element) => {
                    const path = element as SVGPathElement;
                    const matrix = path.getScreenCTM();
                    if (!matrix) throw new Error('Connector transform is unavailable');
                    return {
                        start: path.getPointAtLength(0).matrixTransform(matrix).y,
                        end: path.getPointAtLength(path.getTotalLength()).matrixTransform(matrix).y,
                    };
                });
                expect(line.start).toBeCloseTo(line.end, 2);
                expect(line.start).toBeCloseTo(
                    type === 'y' ? expense.y : expense.y + expense.height,
                    0,
                );

                await page.mouse.move(
                    expense.x + expense.width / 2,
                    expense.y + expense.height / 2,
                );
                const tooltip = page.locator('.gcharts-tooltip');
                await expect(
                    tooltip.getByRole('row', {name: 'Subtotal 80', exact: true}),
                ).toBeVisible();

                if (type !== 'y') {
                    const total = await expectInterval(1, 0, 80);
                    await page.mouse.move(total.x + total.width / 2, total.y + total.height / 2);
                    await expect(
                        tooltip.getByRole('row', {name: 'Total 80', exact: true}),
                    ).toBeVisible();
                }
            });
        }
    });

    test('legend visibility updates the balance before applying X zoom', async ({mount, page}) => {
        const points: WaterfallSeriesData[] = [
            {x: 'Opening', y: 100},
            {x: 'Expense', y: -20},
            {x: 'Income', y: 25},
            {x: 'Total', total: true},
        ];
        const component = await mount(
            <ChartTestStory
                data={{
                    chart: {zoom: {enabled: true, type: 'x'}},
                    legend: {enabled: true},
                    xAxis: {type: 'category', categories: points.map((point) => String(point.x))},
                    yAxis: [{min: 0, max: 150}],
                    series: {
                        data: [
                            {
                                type: 'waterfall',
                                name: 'Balance',
                                data: points,
                                legend: {itemText: {negative: 'Expenses'}},
                            },
                        ],
                    },
                }}
                styles={{width: 600, height: 360}}
            />,
        );
        const bars = component.locator('.gcharts-waterfall__segment');
        const legendItem = component
            .locator('.gcharts-legend')
            .getByText('Expenses', {exact: true});
        const tooltip = page.locator('.gcharts-tooltip');
        const expectTotal = async (value: number) => {
            const {x, y, width, height} = await getLocatorBoundingBox(bars.last());
            await page.mouse.move(x + width / 2, y + height / 2);
            await expect(
                tooltip.getByRole('row', {name: `Total ${value}`, exact: true}),
            ).toBeVisible();
        };

        await expect(bars).toHaveCount(4);
        await legendItem.click({modifiers: ['ControlOrMeta']});
        await expect(bars).toHaveCount(3);
        await expectTotal(125);

        const plot = await getLocatorBoundingBox(component.locator('.gcharts-brush .overlay'));
        const brushY = plot.y + plot.height / 2;
        await page.mouse.move(plot.x + plot.width * 0.45, brushY);
        await page.mouse.down();
        await page.mouse.move(plot.x + plot.width * 0.9, brushY, {steps: 4});
        await page.mouse.up();
        await expect(component.locator('.gcharts-chart__reset-zoom-button')).toBeVisible();
        await expect(bars).toHaveCount(2);
        await expectTotal(125);

        await legendItem.click({modifiers: ['ControlOrMeta']});
        await expectTotal(105);
    });

    test.describe('Tooltip', () => {
        test('Datetime header in the runnable docs example', async ({mount, page}, testInfo) => {
            const component = await mount(
                <div style={{width: 500, height: 300}}>
                    <WaterfallHeaderTooltipExample />
                </div>,
            );
            await component.locator('.gcharts-waterfall__segment').first().hover();
            const tooltip = page.locator('.gcharts-tooltip');
            await expect(tooltip.getByText('01.01.25', {exact: true})).toBeVisible();
            await component.screenshot({path: testInfo.outputPath('waterfall-date-header.png')});
        });

        test('Income column', async ({page, mount}) => {
            page.setViewportSize({width: 450, height: 280});
            const component = await mount(<ChartTestStory data={waterfallBasicData} />);

            const incomeColumn = component.locator('.gcharts-waterfall__segment').nth(1);
            await expect(incomeColumn).toBeVisible();
            const incomeColumnBox = await getLocatorBoundingBox(incomeColumn);
            await page.mouse.move(
                Math.round(incomeColumnBox.x + incomeColumnBox.width / 2),
                Math.round(incomeColumnBox.y + incomeColumnBox.height / 2),
            );

            const tooltip = page.locator('.gcharts-tooltip');
            await expect(tooltip).toHaveScreenshot();
        });

        test('Totals column', async ({page, mount}) => {
            await page.setViewportSize({width: 450, height: 280});
            const component = await mount(<ChartTestStory data={waterfallBasicData} />);

            const svg = component.locator('svg');
            const initialSvgBox = await getLocatorBoundingBox(svg);
            const totalColumn = component.locator('.gcharts-waterfall__segment').last();
            await expect(totalColumn).toBeVisible();
            const totalColumnBox = await getLocatorBoundingBox(totalColumn);
            const pointerX = Math.round(totalColumnBox.x + totalColumnBox.width / 2);
            const pointerY = Math.round(totalColumnBox.y + totalColumnBox.height / 2);
            await page.mouse.move(pointerX, pointerY);

            const tooltip = page.locator('.gcharts-tooltip');
            await expect(tooltip.getByText('2025', {exact: true})).toBeVisible();
            await expect(tooltip.getByRole('row', {name: 'Total 72', exact: true})).toBeVisible();

            for (const scrollY of [0, 8]) {
                await page.evaluate((y) => window.scrollTo(0, y), scrollY);
                await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(scrollY);
                await expect
                    .poll(async () => {
                        const box = await tooltip.boundingBox();
                        const svgBox = await getLocatorBoundingBox(svg);
                        const expectedY = pointerY + svgBox.y - initialSvgBox.y;
                        return (
                            box &&
                            Math.max(
                                Math.abs(box.x + box.width - pointerX + 20),
                                Math.abs(box.y + box.height / 2 - expectedY),
                            )
                        );
                    })
                    .toBeLessThanOrEqual(2);
            }
        });

        test('Overrided tooltip.rows.cells', async ({page, mount}) => {
            page.setViewportSize({width: 450, height: 280});
            const data = [
                {y: 97, x: '2024'},
                {y: 10, x: 'revenue', custom: {icon: '💵'}},
                {y: -20, x: 'fixed costs', custom: {icon: '💸'}},
                {y: -15, x: 'cost price'},
                {total: true, x: '2025'},
            ];

            const chartData: ChartData = {
                series: {
                    data: [
                        {
                            type: 'waterfall',
                            data,
                            name: 'Profit',
                            legend: {
                                itemText: {
                                    positive: 'income',
                                    negative: 'outcome',
                                    totals: 'totals',
                                },
                            },
                            // It is not necessary to put it in the custom so - you can simply define the value/formatting in the method.
                            // But playwright doesn't work well with serializing a function to pass to a component.
                            custom: {subtotalsIcon: '🧮', subtotalsLabel: 'Subtotal'},
                        },
                    ],
                },
                xAxis: {
                    type: 'category',
                    categories: data.map((d) => d.x),
                    labels: {autoRotation: false},
                },
                legend: {enabled: true},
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
                        {
                            cells: [
                                {
                                    id: 'icon',
                                    source: 'series.custom.subtotalsIcon',
                                },
                                {
                                    id: 'name',
                                    source: 'series.custom.subtotalsLabel',
                                    align: 'start',
                                },
                                {
                                    id: 'value',
                                    source: 'subTotal',
                                },
                            ],
                        },
                    ],
                },
            };

            const component = await mount(<ChartTestStory data={chartData} />);

            const incomeColumn = component.locator('.gcharts-waterfall__segment').nth(1);
            await expect(incomeColumn).toBeVisible();
            const incomeColumnBox = await getLocatorBoundingBox(incomeColumn);
            await page.mouse.move(
                Math.round(incomeColumnBox.x + incomeColumnBox.width / 2),
                Math.round(incomeColumnBox.y + incomeColumnBox.height / 2),
            );

            const tooltip = page.locator('.gcharts-tooltip');
            await expect(tooltip).toHaveScreenshot();
        });
    });

    test('nullMode=skip', async ({mount}) => {
        const component = await mount(<ChartTestStory data={waterfallNullModeSkipData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('nullMode=zero', async ({mount}) => {
        const component = await mount(<ChartTestStory data={waterfallNullModeZeroData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('With multiple total columns', async ({mount}) => {
        const dataWithTotals: WaterfallSeriesData[] = [
            {x: 'A', y: 10},
            {x: 'Total1', y: 0, total: true},
            {x: 'D', y: 25},
            {x: 'Total2', y: 0, total: true},
        ];

        const waterfallDataWithTotals: ChartData = {
            series: {
                data: [
                    {
                        type: 'waterfall',
                        name: 'Series',
                        data: dataWithTotals,
                        nullMode: 'skip',
                    },
                ],
            },
            xAxis: {
                type: 'category',
                categories: dataWithTotals.map((d) => d.x) as string[],
            },
        };

        const component = await mount(<ChartTestStory data={waterfallDataWithTotals} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Connectors with a negative total', async ({mount}) => {
        const chartData: ChartData = {
            series: {
                data: [
                    {
                        type: 'waterfall',
                        name: 'Series',
                        data: [
                            {x: 0, y: -10},
                            {x: 1, total: true},
                        ],
                    },
                ],
            },
            xAxis: {
                type: 'category',
                categories: ['Loss', 'Total'],
            },
        };
        const component = await mount(<ChartTestStory data={chartData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Negative subtotals fit the automatic Y domain', async ({mount, page}) => {
        const data: WaterfallSeriesData[] = [
            {x: 'Loss', y: -10},
            {x: 'Negative total', total: true, y: 100},
            {x: 'Income', y: 15},
            {x: 'Positive total', total: true, y: -100},
            {x: 'Expense', y: -5},
            {x: 'Zero total', total: true},
        ];
        const component = await mount(
            <ChartTestStory
                data={{
                    series: {data: [{type: 'waterfall', name: 'Balance', data}]},
                    xAxis: {type: 'category', categories: data.map((d) => String(d.x))},
                    legend: {enabled: false},
                }}
                styles={{width: 700, height: 300}}
            />,
        );

        const bars = component.locator('.gcharts-waterfall__segment');
        await expect(bars).toHaveCount(data.length);
        const waterfall = component.locator('.gcharts-waterfall');
        await expect(waterfall).toHaveAttribute('clip-path', /^url\(#.+\)$/);
        const clipPath = await waterfall.getAttribute('clip-path');
        const clipPathId = clipPath?.match(/^url\(#(.+)\)$/)?.[1];
        const plotBounds = component.locator(`clipPath[id="${clipPathId}"] rect`);
        await expect(plotBounds).toHaveCount(1);
        await expect
            .poll(async () => {
                const plotHeight = Number(await plotBounds.getAttribute('height'));
                return bars.evaluateAll(
                    (elements, height) =>
                        Math.max(
                            0,
                            ...elements.flatMap((element) => {
                                const bounds = (element as SVGGraphicsElement).getBBox();
                                return [-bounds.y, bounds.y + bounds.height - height];
                            }),
                        ),
                    plotHeight,
                );
            })
            .toBeCloseTo(0, 2);

        const connectors = component.locator('.gcharts-waterfall__connector[d]');
        await expect(connectors).toHaveCount(data.length - 1);
        await expect
            .poll(() =>
                connectors.evaluateAll((elements) =>
                    Math.max(
                        ...elements.map(
                            (element) => (element as SVGGraphicsElement).getBBox().height,
                        ),
                    ),
                ),
            )
            .toBeCloseTo(0, 2);

        await bars.nth(1).hover();
        await expect(page.locator('.gcharts-tooltip')).toContainText('-10');
    });
});
