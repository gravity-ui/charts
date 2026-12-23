import React from 'react';

import {expect, test} from '@playwright/experimental-ct-react';
import type {Locator} from '@playwright/test';

import {ChartTestStory} from '../../playwright/components/ChartTestStory';
import type {ChartData} from '../types';

import {getLocatorBoundingBox} from './utils';

async function expectOpacities(locator: Locator, expected: number[]) {
    const read = () =>
        locator.evaluateAll((nodes) => nodes.map((node) => Number(getComputedStyle(node).opacity)));
    await expect.poll(read).toEqual(expected);
}

for (const {name, inactive, expected, html = false} of [
    {name: 'zero', inactive: {enabled: true, opacity: 0}, expected: 0},
    {name: 'HTML', html: true, inactive: {enabled: true, opacity: 0.2}, expected: 0.2},
    {name: 'default', inactive: {enabled: true}, expected: 0.5},
    {name: 'disabled', inactive: {enabled: false, opacity: 0}, expected: undefined},
]) {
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
                    dataLabels: {enabled: true, html},
                    data: [{x0: 0, x1: 10, y, label: y, opacity: index ? 0.4 : undefined}],
                })),
            },
        };
        const component = await mount(<ChartTestStory data={data} />);
        const segments = component.locator('.gcharts-x-range__segment');
        const borders = component.locator('.gcharts-x-range__segment-border');
        const labels = component.locator(
            html ? '.gcharts-chart__html-layer-item' : '.gcharts-x-range__label',
        );

        const awayFromLabel = {x: 10, y: 10};
        await segments.first().hover({position: awayFromLabel});
        await expectOpacities(segments, [0.7, expected ?? 0.4]);
        await expectOpacities(borders, [0.7, expected ?? 0.4]);
        await expectOpacities(labels, [1, expected ?? 1]);
        await segments.last().hover({position: awayFromLabel});
        await expectOpacities(segments, [expected ?? 0.7, 0.4]);
        await expectOpacities(labels, [expected ?? 1, 1]);
        await page.mouse.move(0, 0);
        await expectOpacities(segments, [0.7, 0.4]);
        await expectOpacities(borders, [0.7, 0.4]);
        await expectOpacities(labels, [1, 1]);
    });
}

test('Waterfall restores point and label opacity after hover', async ({mount, page}) => {
    const data: ChartData = {
        legend: {enabled: false},
        tooltip: {enabled: false},
        xAxis: {type: 'category', categories: ['A', 'B']},
        series: {
            options: {waterfall: {states: {inactive: {enabled: true, opacity: 0}}}},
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
    await expectOpacities(segments, [0.7, 0]);
    await expectOpacities(labels, [1, 0]);
    await page.mouse.move(0, 0);
    await expectOpacities(segments, [0.7, 0.4]);
    await expectOpacities(labels, [1, 1]);
});

for (const html of [true, false]) {
    test(`Treemap ${html ? 'HTML' : 'SVG'} labels follow inactive state across updates`, async ({
        mount,
        page,
    }) => {
        function createData(enabled: boolean, opacity: number): ChartData {
            return {
                legend: {enabled: false},
                tooltip: {enabled: false},
                series: {
                    options: {treemap: {states: {inactive: {enabled, opacity}}}},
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
        }

        const component = await mount(<ChartTestStory data={createData(true, 0.2)} />);
        const labels = component.locator(
            html ? '.gcharts-chart__html-layer-item' : '.gcharts-treemap__label',
        );
        const first = component.locator('rect#first');
        const second = component.locator('rect#second');

        await first.hover();
        await expectOpacities(labels, [1, 0.2, 0.2]);
        await expect(second).toHaveCSS('opacity', '0.08');
        await second.hover();
        await expectOpacities(labels, [0.2, 1, 1]);
        await expect(second).toHaveCSS('opacity', '0.4');
        await page.mouse.move(0, 0);
        await expectOpacities(labels, [1, 1, 1]);

        await component.update(<ChartTestStory data={createData(true, 0)} />);
        await first.hover();
        await expectOpacities(labels, [1, 0, 0]);
        await component.update(<ChartTestStory data={createData(false, 0)} />);
        await expectOpacities(labels, [1, 1, 1]);
        await second.hover();
        await expectOpacities(labels, [1, 1, 1]);
    });
}

for (const html of [true, false]) {
    test(`Scatter restores marker opacity and ${html ? 'HTML' : 'SVG'} labels after hover`, async ({
        mount,
        page,
    }) => {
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
                    dataLabels: {enabled: true, html},
                    data: [{x: index ? 7 : 3, y: 5, label: name, opacity: 0.4}],
                })),
            },
        };
        const component = await mount(<ChartTestStory data={data} />);
        const markers = component.locator('.gcharts-scatter .gcharts-marker__wrapper');
        const labels = component.locator(
            html ? '.gcharts-chart__html-layer-item' : '.gcharts-scatter__label',
        );
        await expect(markers).toHaveCount(2);
        await markers.last().hover();
        await expectOpacities(markers, [0, 0.4]);
        await expectOpacities(labels, [0, 1]);
        await page.mouse.move(0, 0);
        await expectOpacities(markers, [0.4, 0.4]);
        await expectOpacities(labels, [1, 1]);
    });
}

for (const type of ['line', 'area', 'area-range'] as const) {
    test(`${type} inactive markers and HTML labels`, async ({mount, page}) => {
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
                    const series = {
                        color,
                        name: color,
                        opacity: 0.4,
                        dataLabels: {enabled: true, html: true, allowOverlap: true},
                    };
                    return type === 'area-range'
                        ? {...series, type, data: xValues.map((x) => ({x, y0: 3, y1: 5}))}
                        : {...series, type, data: xValues.map((x) => ({x, y: 5}))};
                }),
            },
        };
        const component = await mount(<ChartTestStory data={data} />);
        const active = component.locator(
            '.gcharts-marker__wrapper:has(.gcharts-marker__symbol[fill="#ff0000"])',
        );
        const other = component.locator(
            '.gcharts-marker__wrapper:has(.gcharts-marker__symbol[fill="#0000ff"])',
        );
        const labels = component.locator('.gcharts-chart__html-layer-item');
        const count = type === 'area-range' ? 4 : 2;
        await expect(other).toHaveCount(count);
        const box = await getLocatorBoundingBox(active.first());
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await expectOpacities(other, Array(count).fill(0));
        await expectOpacities(labels, [1, 1, 0, 0]);
        await expect(active.nth(1)).toHaveCSS('opacity', '1');
        await page.mouse.move(0, 0);
        await expectOpacities(other, Array(count).fill(1));
        await expectOpacities(labels, [1, 1, 1, 1]);
    });
}

for (const type of ['bar-x', 'bar-y'] as const) {
    test(`${type} HTML labels use inactive opacity directly`, async ({mount, page}) => {
        const data: ChartData = {
            legend: {enabled: false},
            tooltip: {enabled: false},
            series: {
                options: {[type]: {states: {inactive: {enabled: true, opacity: 0.2}}}},
                data: [10, 30].map((value) => ({
                    type,
                    name: String(value),
                    opacity: 0.5,
                    data: [{x: value, y: value}],
                    dataLabels: {enabled: true, html: true},
                })),
            },
        };
        const component = await mount(<ChartTestStory data={data} />);
        const labels = component.locator('.gcharts-chart__html-layer-item');

        await component.locator(`.gcharts-${type}__segment`).first().hover();
        await expectOpacities(labels, [1, 0.2]);
        await page.mouse.move(0, 0);
        await expectOpacities(labels, [1, 1]);
    });
}

test('bar-x skips inactive styling when no point is eligible for hover', async ({mount}) => {
    const data: ChartData = {
        series: {
            options: {'bar-x': {states: {inactive: {enabled: true, opacity: 0}}}},
            data: [
                {
                    type: 'bar-x',
                    name: 'Plan',
                    tooltip: {enabled: false},
                    dataLabels: {enabled: true, html: true},
                    data: [{x: 1, y: 10, opacity: 0.5}],
                },
            ],
        },
    };
    const component = await mount(<ChartTestStory data={data} />);
    const bar = component.locator('.gcharts-bar-x__segment');
    await bar.hover();
    await expect(bar).toHaveCSS('opacity', '0.5');
    await expect(component.locator('.gcharts-chart__html-layer-item')).toHaveCSS('opacity', '1');
});

for (const type of ['pie', 'treemap'] as const) {
    test(`${type} inactive state follows the closest point with scatter first`, async ({
        mount,
        page,
    }) => {
        const points = [
            {id: 'first', name: 'A', value: 10},
            {id: 'second', name: 'B', value: 10},
        ];
        const data: ChartData = {
            legend: {enabled: false},
            tooltip: {enabled: false},
            series: {
                options: {[type]: {states: {inactive: {enabled: true, opacity: 0}}}},
                data: [
                    {type: 'scatter', name: 'Scatter', data: [{x: 1, y: 1}]},
                    {
                        type,
                        name: 'Values',
                        dataLabels: {enabled: true, html: true},
                        data: points,
                    },
                ],
            },
        };
        const component = await mount(<ChartTestStory data={data} />);
        const shapes = component.locator(
            type === 'pie' ? '.gcharts-pie__segment' : 'rect#first, rect#second',
        );
        const labels = component.locator('.gcharts-chart__html-layer-item');
        const box = await getLocatorBoundingBox(shapes.first());
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await expectOpacities(shapes, [1, 0]);
        await expectOpacities(labels, [1, 0]);
        await page.mouse.move(0, 0);
        await expectOpacities(shapes, [1, 1]);
        await expectOpacities(labels, [1, 1]);
    });
}

test('Zero inactive opacity prevents clicking and focusing a hidden HTML label', async ({
    mount,
    page,
}) => {
    const data: ChartData = {
        legend: {enabled: false},
        tooltip: {enabled: false},
        series: {
            options: {treemap: {states: {inactive: {enabled: true, opacity: 0}}}},
            data: [
                {
                    type: 'treemap',
                    name: 'Values',
                    dataLabels: {enabled: true, html: true},
                    data: [
                        {id: 'first', name: 'A', value: 10},
                        {id: 'second', name: '<a href="#second">B</a>', value: 10},
                    ],
                },
            ],
        },
    };
    const component = await mount(<ChartTestStory data={data} />);
    const label = component
        .locator('.gcharts-chart__html-layer-item')
        .filter({has: page.locator('a')});
    const checkLink = () =>
        label.locator('a').evaluate((link) => {
            const box = link.getBoundingClientRect();
            const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
            link.focus();
            return {clickable: hit === link, focused: document.activeElement === link};
        });
    await component.locator('rect#first').hover();
    await expect(label).toHaveCSS('opacity', '0');
    await expect.poll(checkLink).toEqual({clickable: false, focused: false});
    await page.mouse.move(0, 0);
    await expect(label).toHaveCSS('opacity', '1');
    await expect.poll(checkLink).toEqual({clickable: true, focused: true});
});
