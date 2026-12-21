import React from 'react';

import {expect, test} from '@playwright/experimental-ct-react';

import {ChartTestStory} from '../../playwright/components/ChartTestStory';
import type {BarXSeries, ChartData} from '../types';

import {getLocatorBoundingBox} from './utils';

const frame = {
    chart: {margin: {top: 0, right: 0, bottom: 0, left: 0}},
    legend: {enabled: false},
    xAxis: {visible: false, min: 0, max: 2},
    yAxis: [{visible: false, min: 0, max: 100}],
};

function getStackedBarData(fontSize: string): ChartData {
    const bars = [50, 20].map(
        (y): BarXSeries => ({
            type: 'bar-x',
            name: String(y),
            stacking: 'normal',
            stackId: 'total',
            data: [{x: 1, y}],
            stackLabels: {enabled: true, style: {fontSize}},
            dataLabels: {enabled: y === 50, style: {fontSize}},
        }),
    );
    return {...frame, series: {data: bars}};
}

test('segment and total labels use the font of their own chart', async ({mount, page}) => {
    await page.addStyleTag({
        content: `
            .small { --size: 12px }
            .large .gcharts-bar-x__labels { --size: 75% }
            .large .gcharts-stack-labels__label { --size: 1em }
        `,
    });
    const data = getStackedBarData('var(--size)');
    const styles = {height: 200, fontSize: '32px'};
    const component = await mount(
        <div>
            <div className="small">
                <ChartTestStory data={data} styles={styles} />
            </div>
            <div className="large">
                <ChartTestStory data={data} styles={styles} />
            </div>
        </div>,
    );
    for (const chart of ['small', 'large']) {
        const svg = component.locator(`.${chart} svg`);
        const plot = await getLocatorBoundingBox(svg);
        const segment = await getLocatorBoundingBox(svg.locator('.gcharts-bar-x__label'));
        const total = await getLocatorBoundingBox(svg.locator('.gcharts-stack-labels__label'));
        // Each label ends 5px above its bar, at 50% and 70% of a 200px plot.
        expect(segment.y + segment.height - plot.y).toBeCloseTo(95, 0);
        expect(total.y + total.height - plot.y).toBeCloseTo(55, 0);
    }
});

test('Bar-Y reserves the same space for relative and absolute SVG label sizes', async ({mount}) => {
    const data = (fontSize: string): ChartData => ({
        ...frame,
        xAxis: {visible: false, min: 0, padding: {max: 'auto'}},
        yAxis: [{visible: false, type: 'category', categories: ['A']}],
        series: {
            data: [
                {
                    type: 'bar-y',
                    name: 'Revenue',
                    data: [{x: 100, y: 'A', label: 'Revenue'}],
                    dataLabels: {enabled: true, padding: 8, style: {fontSize}},
                },
            ],
        },
    });
    const styles = {width: 400, height: 160, fontSize: '24px'};
    const component = await mount(
        <div>
            <ChartTestStory data={data('36px')} styles={styles} />
            <ChartTestStory data={data('1.5em')} styles={styles} />
        </div>,
    );
    const bars = component.locator('.gcharts-bar-y__segment');
    const labels = component.locator('.gcharts-bar-y__label');
    await expect(labels).toHaveCount(2);
    const pixels = await getLocatorBoundingBox(bars.first());
    const relative = await getLocatorBoundingBox(bars.last());
    const label = await getLocatorBoundingBox(labels.last());
    const svg = await getLocatorBoundingBox(component.locator('svg').last());
    expect(relative.width).toBeCloseTo(pixels.width, 0);
    expect(label.x - relative.x - relative.width).toBeGreaterThanOrEqual(7);
    expect(label.x + label.width).toBeLessThanOrEqual(svg.x + svg.width + 1);
});

test('Line remeasures labels after resizing with unchanged data and no legend', async ({mount}) => {
    const data: ChartData = {
        ...frame,
        series: {
            data: [
                {
                    type: 'line',
                    name: 'Revenue',
                    data: [{x: 1, y: 50, label: 'Revenue'}],
                    dataLabels: {enabled: true, style: {fontSize: '1em'}},
                },
            ],
        },
    };
    const component = await mount(
        <ChartTestStory data={data} styles={{width: 400, fontSize: '16px'}} />,
    );
    const label = component.locator('.gcharts-line__label');
    const before = await getLocatorBoundingBox(label);
    await component.update(<ChartTestStory data={data} styles={{width: 500, fontSize: '32px'}} />);
    const svg = component.locator('svg');
    await expect(svg).toHaveAttribute('width', '500');
    await expect
        .poll(async () => {
            const box = await getLocatorBoundingBox(label);
            const plot = await getLocatorBoundingBox(svg);
            return box.x + box.width / 2 - plot.x;
        })
        .toBeCloseTo(250, 0);
    expect((await getLocatorBoundingBox(label)).width).toBeGreaterThan(before.width * 1.9);
});

test('Pie and Radar inherit the font size of the nested SVG group', async ({mount, page}) => {
    await page.addStyleTag({
        content: '.gcharts-pie__labels > g, .gcharts-radar__labels > g { font-size: 24px }',
    });
    const data = (type: 'pie' | 'radar', fontSize: string): ChartData => {
        const dataLabels = {enabled: true, style: {fontSize}};
        const points = ['A', 'B', 'C'].map((name, i) => ({name, value: i + 1}));
        const categories = points.map(({name}) => ({key: name}));
        return {
            legend: {enabled: false},
            series: {
                data: [
                    type === 'pie'
                        ? {type, data: points, dataLabels}
                        : {type, data: points, categories, dataLabels},
                ],
            },
        };
    };
    const component = await mount(
        <div>
            <ChartTestStory data={data('pie', '24px')} />
            <ChartTestStory data={data('pie', '1em')} />
            <ChartTestStory data={data('radar', '24px')} />
            <ChartTestStory data={data('radar', '1em')} />
        </div>,
    );
    for (const type of ['pie', 'radar']) {
        const groups = component.locator(`.gcharts-${type}__labels`);
        await expect(groups.locator('text')).toHaveCount(6);
        const [pixels, relative] = await groups.evaluateAll((elements) =>
            elements.map((group) =>
                Array.from(group.querySelectorAll('text'), (label) => {
                    const {x, y} = label.getBBox();
                    return {x, y};
                }),
            ),
        );
        expect(relative).toEqual(pixels);
    }
});
