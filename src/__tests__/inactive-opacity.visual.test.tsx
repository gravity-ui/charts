import React from 'react';

import {expect, test} from '@playwright/experimental-ct-react';

import {ChartTestStory} from '../../playwright/components/ChartTestStory';
import type {ChartData} from '../types';

import {getLocatorBoundingBox} from './utils';

const cases = [
    {name: 'zero', inactive: {enabled: true, opacity: 0}, expected: '0'},
    {name: 'nonzero', inactive: {enabled: true, opacity: 0.2}, expected: '0.2'},
    {name: 'default', inactive: {enabled: true}, expected: '0.5'},
    {name: 'disabled', inactive: {enabled: false, opacity: 0}, expected: undefined},
];

for (const {name, inactive, expected} of cases) {
    test(`X-Range inactive opacity (${name})`, async ({mount, page}) => {
        const data: ChartData = {
            legend: {enabled: false},
            tooltip: {enabled: false},
            yAxis: [{type: 'category', categories: ['A', 'B']}],
            series: {
                options: {'x-range': {states: {inactive}}},
                data: ['A', 'B'].map((y, index) => ({
                    type: 'x-range',
                    name: y,
                    opacity: 0.7,
                    borderWidth: 2,
                    dataLabels: {enabled: true},
                    data: [{x0: 0, x1: 10, y, label: y, opacity: index ? 0.4 : undefined}],
                })),
            },
        };
        const component = await mount(<ChartTestStory data={data} />);
        const segments = component.locator('.gcharts-x-range__segment');
        const borders = component.locator('.gcharts-x-range__segment-border');
        const labels = component.locator('.gcharts-x-range__label');

        async function checkOpacity(index: number, opacity: string, labelOpacity: string) {
            await expect(segments.nth(index)).toHaveCSS('opacity', opacity);
            await expect(borders.nth(index)).toHaveCSS('opacity', opacity);
            await expect(labels.nth(index)).toHaveCSS('opacity', labelOpacity);
        }

        await segments.first().hover();
        await checkOpacity(0, '0.7', '1');
        await checkOpacity(1, expected ?? '0.4', expected ?? '1');
        await segments.last().hover();
        await checkOpacity(0, expected ?? '0.7', expected ?? '1');
        await checkOpacity(1, '0.4', '1');
        await page.mouse.move(0, 0);
        await checkOpacity(0, '0.7', '1');
        await checkOpacity(1, '0.4', '1');
    });

    test(`Waterfall inactive opacity (${name})`, async ({mount, page}) => {
        const data: ChartData = {
            legend: {enabled: false},
            tooltip: {enabled: false},
            xAxis: {type: 'category', categories: ['A', 'B']},
            series: {
                options: {waterfall: {states: {inactive}}},
                data: [
                    {
                        type: 'waterfall',
                        name: 'Change',
                        data: [
                            {x: 0, y: 8, opacity: 0.7},
                            {x: 1, y: -3, opacity: 0.4},
                        ],
                    },
                ],
            },
        };
        const component = await mount(<ChartTestStory data={data} />);
        const segments = component.locator('.gcharts-waterfall__segment');
        const labels = component.locator('.gcharts-waterfall__label');

        await segments.first().hover();
        await expect(segments.first()).toHaveCSS('opacity', '0.7');
        await expect(segments.last()).toHaveCSS('opacity', expected ?? '0.4');
        await expect(labels.first()).toHaveCSS('opacity', '1');
        await expect(labels.last()).toHaveCSS('opacity', expected ?? '1');
        await page.mouse.move(0, 0);
        await expect(segments.first()).toHaveCSS('opacity', '0.7');
        await expect(segments.last()).toHaveCSS('opacity', '0.4');
        await expect(labels.last()).toHaveCSS('opacity', '1');
    });

    for (const html of [true, false]) {
        test(`Treemap ${html ? 'HTML' : 'SVG'} label inactive opacity (${name})`, async ({
            mount,
            page,
        }) => {
            const data: ChartData = {
                legend: {enabled: false},
                tooltip: {enabled: false},
                series: {
                    options: {treemap: {states: {inactive}}},
                    data: [
                        {
                            type: 'treemap',
                            name: 'Values',
                            dataLabels: {enabled: true, html},
                            data: [
                                {id: 'first', name: 'A', value: 10},
                                {id: 'second', name: ['B', 'C'], value: 10, opacity: 0.4},
                            ],
                        },
                    ],
                },
            };
            const component = await mount(<ChartTestStory data={data} />);
            const labels = component.locator(
                html ? '.gcharts-chart__html-layer-item' : '.gcharts-treemap__label',
            );
            await expect(labels).toHaveCount(3);
            await component.locator('rect#first').hover();
            await expect(labels.first()).toHaveCSS('opacity', '1');
            await expect(labels.nth(1)).toHaveCSS('opacity', expected ?? '1');
            await expect(labels.last()).toHaveCSS('opacity', expected ?? '1');
            await component.locator('rect#second').hover();
            await expect(labels.first()).toHaveCSS('opacity', expected ?? '1');
            await expect(labels.nth(1)).toHaveCSS('opacity', '1');
            await expect(labels.last()).toHaveCSS('opacity', '1');
            await page.mouse.move(0, 0);
            await expect(labels.first()).toHaveCSS('opacity', '1');
            await expect(component.locator('rect#second')).toHaveCSS('opacity', '0.4');

            if (html && expected === '0') {
                await component.locator('rect#first').hover();
                await expect(labels.last()).toHaveCSS('opacity', '0');
                const updated = {
                    ...data,
                    series: {
                        ...data.series,
                        options: {treemap: {states: {inactive: {enabled: false}}}},
                    },
                };
                await component.update(<ChartTestStory data={updated} />);
                await expect(labels.last()).toHaveCSS('opacity', '1');
            }
        });
    }
}

test('Scatter restores marker opacity and SVG labels after hover', async ({mount, page}) => {
    const data: ChartData = {
        legend: {enabled: false},
        tooltip: {enabled: false},
        xAxis: {min: 0, max: 10},
        yAxis: [{min: 0, max: 10}],
        series: {
            options: {scatter: {states: {inactive: {enabled: true, opacity: 0}}}},
            data: ['A', 'B'].map((name, index) => ({
                type: 'scatter',
                name,
                dataLabels: {enabled: true},
                data: [{x: index ? 7 : 3, y: 5, label: name, opacity: 0.4}],
            })),
        },
    };
    const component = await mount(<ChartTestStory data={data} />);
    const markers = component.locator('.gcharts-scatter .gcharts-marker__wrapper');
    const labels = component.locator('.gcharts-scatter__label');
    await expect(markers).toHaveCount(2);
    // Hover raises the selected marker to the end of the plot.
    await markers.last().hover();
    await expect(markers.first()).toHaveCSS('opacity', '0');
    await expect(labels.first()).toHaveCSS('opacity', '0');
    await expect(markers.last()).toHaveCSS('opacity', '0.4');
    await expect(labels.last()).toHaveCSS('opacity', '1');
    await page.mouse.move(0, 0);
    await expect(markers.first()).toHaveCSS('opacity', '0.4');
    await expect(labels.first()).toHaveCSS('opacity', '1');
});

for (const type of ['line', 'area', 'area-range'] as const) {
    test(`${type} inactive opacity applies to permanent markers`, async ({mount, page}) => {
        const data: ChartData = {
            legend: {enabled: false},
            tooltip: {enabled: false},
            xAxis: {min: 0, max: 10},
            yAxis: [{min: 0, max: 10}],
            series: {
                options: {
                    [type]: {
                        marker: {enabled: true},
                        states: {inactive: {enabled: true, opacity: 0}},
                    },
                },
                data: ['#ff0000', '#0000ff'].map((color, index) => {
                    const xValues = index ? [6, 8] : [2, 4];
                    const series = {color, name: color, opacity: 0.4};
                    return type === 'area-range'
                        ? {...series, type, data: xValues.map((x) => ({x, y0: 3, y1: 5}))}
                        : {...series, type, data: xValues.map((x) => ({x, y: 5}))};
                }),
            },
        };
        const component = await mount(<ChartTestStory data={data} />);
        const marker = component.locator('.gcharts-marker__symbol[fill="#ff0000"]').first();
        const other = component.locator(
            '.gcharts-marker__wrapper:has(.gcharts-marker__symbol[fill="#0000ff"])',
        );
        await expect(other).toHaveCount(type === 'area-range' ? 4 : 2);
        const box = await getLocatorBoundingBox(marker);
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await expect(other.first()).toHaveCSS('opacity', '0');
        await expect(other.last()).toHaveCSS('opacity', '0');
        await page.mouse.move(0, 0);
        await expect(other.first()).toHaveCSS('opacity', '1');
        await expect(other.last()).toHaveCSS('opacity', '1');
    });
}
