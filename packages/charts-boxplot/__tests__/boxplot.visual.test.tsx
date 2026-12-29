import React from 'react';

import {expect, test} from '@playwright/experimental-ct-react';

import type {BoxplotChartData} from '@gravity-ui/charts-boxplot';

import {getLocatorBoundingBox} from '../../../src/__tests__/utils';

import {BoxplotTestStory} from './BoxplotTestStory';

const data: BoxplotChartData = {
    xAxis: {type: 'category', categories: ['Search', 'Details']},
    yAxis: [{title: {text: 'Response time, ms'}}],
    legend: {enabled: true},
    tooltip: {valueFormat: {type: 'number', precision: 1}},
    series: {
        options: {
            boxplot: {
                borderRadius: 6,
                barMaxWidth: 44,
                whiskers: {capWidth: '60%'},
                outliers: {marker: {radius: 5}},
                states: {inactive: {enabled: true}},
            },
        },
        data: [
            {
                type: 'boxplot',
                name: 'Before',
                dataLabels: {enabled: true},
                data: [
                    {
                        x: 0,
                        low: 10,
                        q1: 14,
                        median: 18,
                        q3: 22,
                        high: 28,
                        label: 'n = 120',
                        outliers: [48, 48],
                    },
                    {x: 1, low: 15, q1: 21, median: 26, q3: 34, high: 45},
                ],
            },
            {
                type: 'boxplot',
                name: 'After',
                borderRadius: 0,
                data: [
                    {x: 'Search', low: 7, q1: 10, median: 13, q3: 15, high: 21, outliers: [35]},
                    {x: 'Details', low: 13, q1: 16, median: 22, q3: 27, high: 31},
                ],
            },
        ],
    },
};

test('grouped boxes, shared tooltip and coincident outliers', async ({mount, page}) => {
    const component = await mount(<BoxplotTestStory data={data} />);
    const boxes = component.locator('.gcharts-boxplot__box');
    await expect(boxes).toHaveCount(4);
    await expect(component.locator('.gcharts-boxplot__label')).toHaveText(['n = 120']);
    await expect(component.locator('svg').first()).toHaveScreenshot();
    const marker = component.locator('.gcharts-boxplot__outlier').nth(1);
    await marker.hover();
    await expect(page.getByText('Max', {exact: true})).toHaveCount(2);
    await expect(page.getByText('Outlier', {exact: true})).toBeVisible();
    await expect(page.locator('.gcharts-tooltip__content-rows-table')).toHaveScreenshot();
    await marker.click();
    await expect(component.locator('output')).toHaveText('{"hits":[1,0],"nearest":1}');
    const first = await getLocatorBoundingBox(boxes.first());
    await page.mouse.click(first.x + first.width / 2, first.y + first.height / 2);
    await expect(component.locator('output')).toHaveText('{"hits":["box"],"nearest":"Before"}');
    await component.locator('.gcharts-legend__item').filter({hasText: 'After'}).click();
    await expect(boxes).toHaveCount(2);
    const remaining = component.locator('.gcharts-boxplot__outlier');
    await expect(remaining).toHaveCount(1);
    const centered = await getLocatorBoundingBox(boxes.first());
    const outlier = await getLocatorBoundingBox(remaining);
    expect(centered.x).toBeGreaterThan(first.x);
    expect(outlier.x + outlier.width / 2).toBeCloseTo(centered.x + centered.width / 2, 1);
});

test('collapsed quartiles, negative values and a mixed series', async ({mount}) => {
    const component = await mount(
        <BoxplotTestStory
            data={{
                ...data,
                series: {
                    data: [
                        {
                            type: 'boxplot',
                            name: 'Range',
                            dataLabels: {enabled: true, html: true},
                            data: [
                                {
                                    x: 0,
                                    low: -8,
                                    q1: -2,
                                    median: -2,
                                    q3: -2,
                                    high: 0,
                                    label: 0,
                                    outliers: [-11],
                                },
                                {x: 1, low: 2, q1: 2, median: 2, q3: 2, high: 2, label: 'No room'},
                            ],
                        },
                        {
                            type: 'line',
                            name: 'Target',
                            data: [
                                {x: 0, y: -4},
                                {x: 1, y: 0},
                            ],
                        },
                    ],
                },
            }}
        />,
    );
    await expect(component.locator('.gcharts-boxplot__median')).toHaveCount(2);
    await expect(component.locator('.gcharts-boxplot__box')).toHaveCount(0);
    await expect(component.locator('.gcharts-chart__html-layer-item')).toHaveText(['0']);
    await expect(component.locator('div').first()).toHaveScreenshot();
});

test('keeps targets when the tooltip is disabled and replaces the old layer', async ({
    mount,
    page,
}) => {
    const point = {x: 0, low: 10, q1: 14, median: 18, q3: 22, high: 28, outliers: [40]};
    const config: BoxplotChartData = {
        xAxis: data.xAxis,
        series: {
            data: [
                {
                    type: 'boxplot',
                    name: 'Latency',
                    tooltip: {enabled: false},
                    data: [{...point, label: 'Search', dataLabels: {enabled: true}}],
                },
            ],
        },
    };
    const component = await mount(<BoxplotTestStory data={config} />);
    const marker = component.locator('.gcharts-boxplot__outlier');
    await marker.click();
    await expect(component.locator('output')).toHaveText('{"hits":[0]}');
    await expect(page.getByText('Outlier', {exact: true})).toHaveCount(0);
    const label = component.locator('.gcharts-boxplot__label');
    await expect(label).toHaveText('Search');
    await component.update(
        <BoxplotTestStory
            data={{
                xAxis: data.xAxis,
                yAxis: [{min: 0, max: 50}],
                series: {
                    data: [
                        {
                            type: 'boxplot',
                            name: 'Latency',
                            dataLabels: {enabled: true},
                            data: [
                                {...point, outliers: []},
                                {
                                    ...point,
                                    x: 1,
                                    label: 'Hidden',
                                    outliers: [],
                                    dataLabels: {enabled: false},
                                },
                            ],
                        },
                    ],
                },
            }}
        />,
    );
    await expect(label).toHaveCount(0);
    await expect(marker).toHaveCount(0);
});

const sample = {x: 0, low: 2, q1: 3, median: 5, q3: 7, high: 8, label: 'Sample'};
const distribution = {
    type: 'boxplot' as const,
    name: 'Range',
    dataLabels: {enabled: true, padding: 0},
    data: [sample],
};
const target = {
    type: 'line' as const,
    name: 'Target',
    data: [
        {x: 0, y: 5},
        {x: 1, y: 5},
    ],
};

test('preserves the source point after category reordering in targets and both closest modes', async ({
    mount,
}) => {
    const component = await mount(
        <BoxplotTestStory
            data={{
                xAxis: {...data.xAxis, order: 'reverse'},
                series: {data: [{...distribution, data: [sample, {...sample, x: 1}]}]},
            }}
        />,
    );
    await component
        .locator('.gcharts-boxplot__box')
        .first()
        .click({position: {x: 10, y: 10}});
    await expect(component.locator('output')).toHaveAttribute('data-source-matches', 'true');
});

for (const order of [undefined, 'reverse'] as const) {
    test(`places a zero-padding label above the painted whisker in ${order ?? 'normal'} order`, async ({
        mount,
    }) => {
        const component = await mount(
            <BoxplotTestStory
                data={{
                    xAxis: data.xAxis,
                    yAxis: [{min: 0, max: 10, order}],
                    series: {data: [distribution], options: {boxplot: {whiskers: {lineWidth: 12}}}},
                }}
            />,
        );
        await expect(component.locator('.gcharts-boxplot__label')).toBeVisible();
        const label = await getLocatorBoundingBox(component.locator('.gcharts-boxplot__label'));
        const paintedTop = await component
            .locator('.gcharts-boxplot__whiskers')
            .evaluate((element: SVGPathElement) => {
                const {x, y} = element.getBBox();
                const halfStroke = parseFloat(getComputedStyle(element).strokeWidth) / 2;
                return new DOMPoint(x, y - halfStroke).matrixTransform(
                    element.getScreenCTM() ?? undefined,
                ).y;
            });
        expect(label.y + label.height).toBeLessThanOrEqual(paintedTop + 1);
    });
}

test('clips outliers to their assigned plot and keeps labels out of the gap', async ({
    mount,
    page,
}) => {
    const component = await mount(
        <BoxplotTestStory
            data={{
                xAxis: data.xAxis,
                split: {enable: true, gap: 30, plots: [{}, {}]},
                yAxis: [
                    {min: 0, max: 10, plotIndex: 0},
                    {min: 0, max: 10, plotIndex: 1},
                ],
                series: {
                    data: [
                        {...distribution, yAxis: 1, data: [{...sample, high: 10, outliers: [18]}]},
                        target,
                    ],
                },
            }}
        />,
    );
    const marker = component.locator('.gcharts-boxplot__outlier');
    await expect(marker).toHaveCount(1);
    const {x, y, width, height} = await getLocatorBoundingBox(marker);
    await page.mouse.click(x + width / 2, y + height / 2);
    await expect(component.locator('output')).toHaveText('{"hits":[],"nearest":"Target"}');
    await expect(component.locator('.gcharts-boxplot__label')).toHaveCount(0);
});

for (const top of [target, distribution]) {
    test(`prefers the upper ${top.type} layer when both shapes are hit`, async ({mount, page}) => {
        const component = await mount(
            <BoxplotTestStory
                data={{
                    xAxis: data.xAxis,
                    yAxis: [{min: 0, max: 10}],
                    series: {data: [top === target ? distribution : target, top]},
                }}
            />,
        );
        const box = await getLocatorBoundingBox(component.locator('.gcharts-boxplot__box'));
        await page.mouse.click(box.x + box.width / 2 + 1, box.y + box.height / 2);
        await expect(component.locator('output')).toContainText(`"nearest":"${top.name}"`);
    });
}

test('a clipped outlier cannot hide a label in another plot', async ({mount}) => {
    const component = await mount(
        <BoxplotTestStory
            data={{
                xAxis: data.xAxis,
                split: {enable: true, gap: 30, plots: [{}, {}]},
                yAxis: [
                    {min: 0, max: 10, plotIndex: 0},
                    {min: 0, max: 10, plotIndex: 1},
                ],
                series: {
                    options: {boxplot: {outliers: {marker: {radius: 18}}}},
                    data: [
                        {...distribution, data: [{...sample, high: 7}]},
                        {
                            type: 'boxplot',
                            name: 'Lower',
                            yAxis: 1,
                            data: [{...sample, outliers: [20]}],
                        },
                    ],
                },
            }}
        />,
    );
    await expect(component.locator('.gcharts-boxplot__label')).toHaveText('Sample');
});
