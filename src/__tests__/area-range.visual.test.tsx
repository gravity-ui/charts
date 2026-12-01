import React from 'react';

import {expect, test} from '@playwright/experimental-ct-react';

import {ChartTestStory} from '../../playwright/components/ChartTestStory';
import {areaRangeBasicData, areaRangeWithLineData} from '../__stories__/__data__';
import type {ChartData} from '../types';

import {AreaRangeEventsTestStory} from './components/AreaRangeEventsTestStory';
import {getLocatorBoundingBox} from './utils';

test.describe('Area range series', () => {
    test('SVG labels are centered without intercepting the pointer', async ({mount}) => {
        const component = await mount(
            <ChartTestStory
                data={{
                    legend: {enabled: false},
                    xAxis: {min: 0, max: 4},
                    yAxis: [{min: 0, max: 30}],
                    series: {
                        data: [
                            {
                                type: 'area-range',
                                name: 'Expected temperature',
                                dataLabels: {enabled: true, padding: 6, style: {fontSize: '16px'}},
                                data: [
                                    {x: 1, y0: 8, y1: 18},
                                    {x: 2, y0: 11, y1: 23},
                                    {x: 3, y0: 10, y1: 20},
                                ],
                            },
                        ],
                    },
                }}
            />,
        );

        const labels = component.locator('.gcharts-area-range__label');
        await expect(labels).toHaveCount(3);
        await expect(component.locator('svg')).toHaveScreenshot();
        await expect(labels.first()).toHaveCSS('pointer-events', 'none');
        await expect(labels.first()).toHaveCSS('user-select', 'none');
    });

    test('hover halos follow both boundaries in both marker modes', async ({mount, page}) => {
        const component = await mount(
            <ChartTestStory
                data={{
                    tooltip: {enabled: false},
                    xAxis: {min: -0.25, max: 1.25},
                    yAxis: [{min: 0, max: 10}],
                    series: {
                        options: {
                            'area-range': {
                                states: {
                                    hover: {marker: {halo: {enabled: true, size: 9, opacity: 0.6}}},
                                },
                            },
                        },
                        data: [
                            {
                                type: 'area-range',
                                name: 'Always visible',
                                marker: {enabled: true},
                                data: [
                                    {x: 0, y0: 6, y1: 8, marker: {color: '#e8590c'}},
                                    {x: 1, y0: 6, y1: 8},
                                ],
                            },
                            {
                                type: 'area-range',
                                name: 'On hover',
                                marker: {enabled: false, symbol: 'square'},
                                data: [
                                    {x: 0, y0: 2, y1: 4, color: '#7048e8'},
                                    {x: 1, y0: 2, y1: 4},
                                ],
                            },
                        ],
                    },
                }}
            />,
        );
        const symbols = component.locator('.gcharts-marker__symbol:visible');
        await expect(symbols).toHaveCount(4);
        const first = await getLocatorBoundingBox(symbols.first());
        const last = await getLocatorBoundingBox(symbols.last());
        const halos = component.locator('.gcharts-marker__halo');

        await page.mouse.move(first.x + first.width / 2, first.y + first.height / 2);
        await expect(halos).toHaveCount(4);
        await expect(component.locator('.gcharts-marker__halo[fill="#e8590c"]')).toHaveCount(2);
        await expect(
            component.locator('.gcharts-marker__halo[fill="#7048e8"]').first(),
        ).toHaveAttribute('opacity', '0.6');
        await expect(symbols).toHaveCount(6);
        await expect(component.locator('svg')).toHaveScreenshot();

        await page.mouse.move(last.x + last.width / 2, last.y + last.height / 2);
        await expect(halos).toHaveCount(4);
        await expect(component.locator('.gcharts-marker__halo[fill="#e8590c"]')).toHaveCount(0);
        await page.mouse.move(500, 400);
        await expect(halos).toHaveCount(0);
        await expect(symbols).toHaveCount(4);
    });

    test('forecast line stays above the band and both series appear in the tooltip', async ({
        mount,
        page,
    }) => {
        const component = await mount(<ChartTestStory data={areaRangeWithLineData} />);
        const region = component.locator('.gcharts-area-range__region');
        const line = component.locator('.gcharts-line > path');
        await expect(line).toHaveAttribute('d', /^M/);
        expect(
            await region.evaluate(
                (element, lineElement) =>
                    lineElement !== null &&
                    element.compareDocumentPosition(lineElement) ===
                        Node.DOCUMENT_POSITION_FOLLOWING,
                await line.elementHandle(),
            ),
        ).toBe(true);
        await expect(component.locator('svg')).toHaveScreenshot();

        const box = await getLocatorBoundingBox(region);
        await page.mouse.move(box.x + box.width * 0.4, box.y + box.height / 2);
        const tooltip = page.locator('.gcharts-tooltip');
        await expect(
            tooltip.getByRole('row').filter({hasText: 'Expected range'}).getByRole('cell').last(),
        ).toHaveText('17 — 25');
        await expect(
            tooltip.getByRole('row').filter({hasText: 'Forecast'}).getByRole('cell').last(),
        ).toHaveText('21');
        await expect(component.locator('.gcharts-marker__halo')).toHaveCount(0);
    });

    for (const permanent of [false, true]) {
        test(`boundary markers match area hover behavior (permanent=${permanent})`, async ({
            mount,
            page,
        }) => {
            const data: ChartData = {
                xAxis: {min: 0, max: 2},
                yAxis: [{min: 0, max: 40}],
                series: {
                    options: {
                        'area-range': {
                            marker: {enabled: permanent, radius: 7},
                            states: {
                                hover: {
                                    marker: {
                                        radius: 3,
                                        borderColor: '#00ff00',
                                        borderWidth: 2,
                                    },
                                },
                            },
                        },
                    },
                    data: [
                        {
                            type: 'area-range',
                            name: 'Band',
                            color: '#5282ff',
                            data: [
                                {x: 0, y0: 10, y1: 30},
                                {x: 1, y0: 10, y1: 30},
                                {x: 2, y0: 10, y1: 30},
                            ],
                        },
                    ],
                },
            };
            const component = await mount(<ChartTestStory data={data} />);
            const symbols = component.locator('.gcharts-marker__symbol');
            await expect(symbols).toHaveCount(permanent ? 6 : 0);
            const box = await getLocatorBoundingBox(
                component.locator('.gcharts-area-range__region'),
            );
            await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
            await expect(symbols).toHaveCount(permanent ? 8 : 2);
            const active = component.locator('.gcharts-marker__symbol[stroke="#00ff00"]');
            await expect(active).toHaveCount(2);
            const bounds = await active.evaluateAll((elements) =>
                elements.map((element) => {
                    const rect = element.getBoundingClientRect();
                    return {x: rect.x + rect.width / 2, y: rect.y + rect.height / 2};
                }),
            );
            expect(bounds[0].x).toBeCloseTo(bounds[1].x, 1);
            expect(Math.abs(bounds[0].y - bounds[1].y)).toBeCloseTo(box.height, 0);
            await page.mouse.move(0, 0);
            await expect(symbols).toHaveCount(permanent ? 6 : 0);
            await expect(active).toHaveCount(0);
        });
    }

    test('point markers and hover disabling keep both boundaries visible as configured', async ({
        mount,
        page,
    }) => {
        const component = await mount(
            <ChartTestStory
                data={{
                    xAxis: {min: 0, max: 2},
                    yAxis: [{min: 0, max: 40}],
                    series: {
                        options: {'area-range': {states: {hover: {marker: {enabled: false}}}}},
                        data: [
                            {
                                type: 'area-range',
                                name: 'Band',
                                data: [
                                    {x: 0, y0: 10, y1: 30},
                                    {
                                        x: 1,
                                        y0: 10,
                                        y1: 30,
                                        marker: {
                                            color: '#ff0000',
                                            states: {normal: {enabled: true}},
                                        },
                                    },
                                    {x: 2, y0: 10, y1: 30},
                                ],
                            },
                        ],
                    },
                }}
            />,
        );
        const symbols = component.locator('.gcharts-marker__symbol');
        await expect(symbols).toHaveCount(2);
        for (const symbol of await symbols.all())
            await expect(symbol).toHaveAttribute('fill', '#ff0000');
        const box = await getLocatorBoundingBox(component.locator('.gcharts-area-range__region'));
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await expect(page.locator('.gcharts-tooltip')).toBeVisible();
        await expect(symbols).toHaveCount(2);
    });

    for (const type of ['y', 'xy'] as const) {
        for (const companion of [undefined, 'line', 'scatter'] as const) {
            test(`${type} zoom keeps the band with ${companion ?? 'no companion'}`, async ({
                mount,
                page,
            }) => {
                const xs = [0, 1, 2, 3, 4];
                const data: ChartData = {
                    chart: {zoom: {enabled: true, type}},
                    xAxis: {min: 0, max: 4},
                    yAxis: [{min: 0, max: 100}],
                    series: {
                        data: [
                            {
                                type: 'area-range',
                                name: 'Band',
                                data: xs.map((x) => ({x, y0: 10, y1: 90})),
                            },
                            ...(companion
                                ? [
                                      {
                                          type: companion,
                                          name: 'Values',
                                          data: xs.map((x) => ({x, y: 50})),
                                      },
                                  ]
                                : []),
                        ],
                    },
                };
                const component = await mount(<ChartTestStory data={data} />);
                const region = component.locator('.gcharts-area-range__region');
                await expect(region).toHaveAttribute('d', /^M/);
                const originalPath = await region.getAttribute('d');
                const box = await getLocatorBoundingBox(
                    component.locator('.gcharts-brush .overlay'),
                );
                await page.mouse.move(box.x + box.width * 0.25, box.y + box.height * 0.25);
                await page.mouse.down();
                await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.75, {
                    steps: 10,
                });
                await page.mouse.up();
                await expect(component.locator('.gcharts-chart__reset-zoom-button')).toBeVisible();
                await expect(region).toHaveAttribute('d', /^M/);
                await expect(region).not.toHaveAttribute('d', originalPath ?? '');
                const bandBox = await getLocatorBoundingBox(region);
                expect(bandBox.width).toBeGreaterThan(0);
                expect(bandBox.height).toBeGreaterThan(0);
                await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
                await expect(page.locator('.gcharts-tooltip')).toContainText('10 — 90');
            });
        }
    }

    test('Basic @webkit', async ({mount}) => {
        const component = await mount(<ChartTestStory data={areaRangeBasicData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Hover and click expose the range point', async ({mount, page}) => {
        const component = await mount(<AreaRangeEventsTestStory data={areaRangeBasicData} />);
        const region = component.locator('.gcharts-area-range__region');
        const initialFill = await region.getAttribute('fill');
        const box = await getLocatorBoundingBox(region);

        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);

        await expect(page.locator('.gcharts-tooltip')).toContainText('—');
        await expect(component.locator('.gcharts-marker__symbol')).toHaveCount(2);
        expect(await region.getAttribute('fill')).not.toBe(initialFill);

        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await expect(component.locator('[data-qa="clicked-range"]')).toContainText('—');
    });
});
