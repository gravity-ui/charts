import React from 'react';

import {expect, test} from '@playwright/experimental-ct-react';
import cloneDeep from 'es-toolkit/compat/cloneDeep';
import merge from 'es-toolkit/compat/merge';

import {ChartTestStory} from '../../playwright/components/ChartTestStory';
import {xRangeBasicData, xRangeContinuousLegendData} from '../__stories__/__data__';
import type {ChartData, DeepPartial, XRangeSeriesData} from '../types';

import {dragElementByCalculatedPosition, getLocatorBoundingBox} from './utils';

function getRangeSliderData(extraData?: DeepPartial<ChartData>): ChartData {
    const data = cloneDeep(xRangeBasicData);
    const defaults: DeepPartial<ChartData> = {
        xAxis: {rangeSlider: {enabled: true}},
        chart: {zoom: {enabled: false}},
    };
    merge(data, defaults, extraData);
    return data;
}

test.describe('X-Range series', () => {
    test('grouped tasks keep labels in their rows', async ({mount}) => {
        const data: ChartData = {
            legend: {enabled: false},
            yAxis: [{type: 'category', categories: ['In progress']}],
            series: {
                data: ['Web', 'API'].map((name) => ({
                    type: 'x-range',
                    name,
                    grouping: true,
                    dataLabels: {enabled: true},
                    data: [{y: 0, x0: 0, x1: 5, label: name}],
                })),
            },
        };
        const component = await mount(<ChartTestStory data={data} styles={{height: 140}} />);
        const segments = component.locator('.gcharts-x-range__segment');
        const labels = component.locator('.gcharts-x-range__label');
        await expect(segments).toHaveCount(2);
        await expect(labels).toHaveCount(2);
        const first = await getLocatorBoundingBox(segments.first());
        const second = await getLocatorBoundingBox(segments.last());
        for (const [i, bar] of [first, second].entries()) {
            const label = await getLocatorBoundingBox(labels.nth(i));
            expect(label.y).toBeGreaterThanOrEqual(bar.y);
            expect(label.y + label.height).toBeLessThanOrEqual(bar.y + bar.height);
        }
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('grouped intervals align with ticks near fixed Y bounds', async ({mount}) => {
        const data: ChartData = {
            legend: {enabled: false},
            yAxis: [{min: 0, max: 100, ticks: {values: [0, 10, 50, 90, 100]}}],
            series: {
                options: {'x-range': {barMaxWidth: 16}},
                data: ['Plan', 'Actual'].map((name) => ({
                    type: 'x-range',
                    name,
                    grouping: true,
                    data: [10, 90].map((y) => ({x0: 1, x1: 4, y})),
                })),
            },
        };
        const component = await mount(<ChartTestStory data={data} styles={{height: 360}} />);
        await expect(component.locator('.gcharts-x-range__segment')).toHaveCount(4);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('fits grouped intervals and Y tick labels at the plot edges', async ({mount}) => {
        const data: ChartData = {
            legend: {enabled: false},
            yAxis: [{ticks: {values: [-0.4, 0, 1]}}],
            series: {
                data: ['A', 'B'].map((name) => ({
                    type: 'x-range',
                    name,
                    grouping: true,
                    data: [0, 1].map((y) => ({x0: 0, x1: 1, y})),
                })),
            },
        };
        const component = await mount(<ChartTestStory data={data} styles={{height: 200}} />);
        const bars = component.locator('.gcharts-x-range__segment');
        await expect(bars).toHaveCount(4);
        const plotHeight = await component
            .locator('.gcharts-chart__content')
            .getAttribute('height');
        const boxes = await bars.evaluateAll((nodes) =>
            nodes.map((node) => {
                const {y, height} = (node as SVGGraphicsElement).getBBox();
                return {y, height};
            }),
        );
        for (const {y, height} of boxes) {
            expect(y).toBeGreaterThanOrEqual(0);
            expect(y + height).toBeLessThanOrEqual(Number(plotHeight));
        }
        await expect(component.locator('.gcharts-y-axis__label')).toContainText([/[-−]0[.,]4/]);
    });

    test('shared rows preserve overlapping intervals and separate tooltip hits', async ({
        mount,
        page,
    }) => {
        const dev = {type: 'x-range', grouping: true, groupId: 'dev'} as const;
        const data: ChartData = {
            legend: {enabled: false},
            yAxis: [{type: 'category', categories: ['Checkout']}],
            series: {
                data: [
                    {...dev, name: 'Plan', data: [{y: 0, x0: 0, x1: 6}]},
                    {...dev, name: 'Actual', barPadding: 0.6, data: [{y: 0, x0: 2, x1: 8}]},
                    {
                        type: 'x-range',
                        name: 'Testing',
                        grouping: true,
                        data: [{y: 0, x0: 4, x1: 10}],
                    },
                ],
            },
        };
        const component = await mount(<ChartTestStory data={data} styles={{height: 140}} />);
        const bars = component.locator('.gcharts-x-range__segment');
        await expect(bars).toHaveCount(3);
        const plan = await getLocatorBoundingBox(bars.nth(0));
        const actual = await getLocatorBoundingBox(bars.nth(1));
        const testing = await getLocatorBoundingBox(bars.nth(2));
        await expect(component.locator('svg')).toHaveScreenshot();

        const rows = page.locator('.gcharts-tooltip__content-row');
        const x = (testing.x + plan.x + plan.width) / 2;
        await page.mouse.move(x, actual.y + actual.height / 2);
        await expect(rows).toHaveCount(2);
        await page.mouse.move(x, testing.y + testing.height / 2);
        await expect(rows).toHaveCount(1);
        await expect(rows).toContainText('Testing');
    });

    test('centers SVG labels like bar-y with inside-center placement', async ({mount}) => {
        const points = [
            {x: 40, y: 'A', label: 'Design'},
            {x: 65, y: 'B', label: 'Planning'},
            {x: 90, y: 'C', label: 'Delivery'},
        ];
        const axes: Pick<ChartData, 'xAxis' | 'yAxis'> = {
            xAxis: {min: 0, max: 100},
            yAxis: [{type: 'category', categories: points.map(({y}) => y)}],
        };
        const dataLabels = {enabled: true, style: {fontSize: '20px'}};
        const series: ChartData['series']['data'] = [
            {
                type: 'bar-y',
                name: 'Work',
                data: points,
                dataLabels: {...dataLabels, placement: ['inside-center']},
            },
            {
                type: 'x-range',
                name: 'Work',
                data: points.map(({x, ...point}) => ({...point, x0: 0, x1: x})),
                dataLabels,
            },
        ];
        const component = await mount(
            <div style={{display: 'flex'}}>
                {series.map((item) => (
                    <ChartTestStory
                        key={item.type}
                        data={{...axes, legend: {enabled: false}, series: {data: [item]}}}
                    />
                ))}
            </div>,
        );

        const barYLabels = component.locator('.gcharts-bar-y__label');
        const xRangeLabels = component.locator('.gcharts-x-range__label');
        const barYSegments = component.locator('.gcharts-bar-y__segment');
        const xRangeSegments = component.locator('.gcharts-x-range__segment');
        await expect(barYLabels).toHaveCount(points.length);
        await expect(xRangeLabels).toHaveCount(points.length);
        const baseline = await barYLabels.first().evaluate((element) => {
            return getComputedStyle(element).dominantBaseline;
        });
        await expect(xRangeLabels.first()).toHaveCSS('dominant-baseline', baseline);

        for (const [index, {label}] of points.entries()) {
            const barYText = await getLocatorBoundingBox(barYLabels.filter({hasText: label}));
            const xRangeText = await getLocatorBoundingBox(xRangeLabels.filter({hasText: label}));
            const barYBar = await getLocatorBoundingBox(barYSegments.nth(index));
            const xRangeBar = await getLocatorBoundingBox(xRangeSegments.nth(index));
            expect(xRangeText.x - xRangeBar.x).toBeCloseTo(barYText.x - barYBar.x, 1);
            expect(xRangeText.y - xRangeBar.y).toBeCloseTo(barYText.y - barYBar.y, 1);
        }
    });

    test('Basic', async ({mount}) => {
        const component = await mount(<ChartTestStory data={xRangeBasicData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Tooltip', async ({mount, page}) => {
        const component = await mount(<ChartTestStory data={xRangeBasicData} />);
        const segment = component.locator('.gcharts-x-range__segment').first();
        const box = await getLocatorBoundingBox(segment);
        await page.mouse.move(
            Math.round(box.x + box.width / 2),
            Math.round(box.y + box.height / 2),
        );
        const tooltip = page.locator('.gcharts-tooltip');
        await expect(tooltip).toHaveScreenshot();
    });

    test('Continuous legend', async ({mount}) => {
        const component = await mount(<ChartTestStory data={xRangeContinuousLegendData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test.describe('Range slider', () => {
        test('fits a grouped interval when the percent stack is excluded from the slider', async ({
            mount,
        }) => {
            const data: ChartData = {
                xAxis: {rangeSlider: {enabled: true, height: 40}},
                series: {
                    data: [
                        {
                            type: 'x-range',
                            name: 'Task',
                            grouping: true,
                            data: [{x0: 1, x1: 4, y: 5}],
                        },
                        {
                            type: 'bar-x',
                            name: 'Share',
                            stacking: 'percent',
                            rangeSlider: {visible: false},
                            data: [{x: 2, y: 10}],
                        },
                    ],
                },
            };
            const component = await mount(<ChartTestStory data={data} />);
            const bar = component.locator('.gcharts-range-slider .gcharts-x-range__segment');
            const {y, height} = await bar.evaluate((node) => {
                const box = (node as SVGGraphicsElement).getBBox();
                return {y: box.y, height: box.height};
            });
            expect(y + height / 2).toBeCloseTo(38);
            expect(y + height).toBeLessThanOrEqual(40);
        });

        test('Basic', async ({mount}) => {
            const data = getRangeSliderData();
            const component = await mount(<ChartTestStory data={data} />);
            await expect(component.locator('svg')).toHaveScreenshot();
        });

        test('Default range size', async ({mount}) => {
            const data = getRangeSliderData({xAxis: {rangeSlider: {defaultRange: {size: 'P1M'}}}});
            const component = await mount(<ChartTestStory data={data} />);
            await expect(component.locator('svg')).toHaveScreenshot();
        });

        test('Drag left handle', async ({mount, page}) => {
            const data = getRangeSliderData();
            const component = await mount(<ChartTestStory data={data} />);
            await dragElementByCalculatedPosition({
                component,
                page,
                selector: '.gcharts-brush .handle--w',
                getDragOptions: ({boundingBox}) => {
                    const startX = boundingBox.x + boundingBox.width / 2;
                    const endX = startX + 80;
                    const y = boundingBox.y + boundingBox.height / 2;
                    return {from: [startX, y], to: [endX, y]};
                },
            });
            await expect(component.locator('svg')).toHaveScreenshot();
        });

        test('Drag right handle', async ({mount, page}) => {
            const data = getRangeSliderData();
            const component = await mount(<ChartTestStory data={data} />);
            await dragElementByCalculatedPosition({
                component,
                page,
                selector: '.gcharts-brush .handle--e',
                getDragOptions: ({boundingBox}) => {
                    const startX = boundingBox.x + boundingBox.width / 2;
                    const endX = startX - 80;
                    const y = boundingBox.y + boundingBox.height / 2;
                    return {from: [startX, y], to: [endX, y]};
                },
            });
            await expect(component.locator('svg')).toHaveScreenshot();
        });
    });

    test('Zoom', async ({mount}) => {
        const zoomData: ChartData = {
            chart: {zoom: {enabled: true}},
            series: {data: xRangeBasicData.series.data},
            xAxis: xRangeBasicData.xAxis,
            yAxis: xRangeBasicData.yAxis,
            tooltip: {enabled: false},
        };
        const component = await mount(<ChartTestStory data={zoomData} />);

        const brushAreaLocator = component.locator('.gcharts-brush');
        const boundingBox = await brushAreaLocator.evaluate((el) => el.getBoundingClientRect());
        const startX = boundingBox.x + boundingBox.width / 10;
        const endX = boundingBox.x + (boundingBox.width / 10) * 2;
        const y = boundingBox.y + boundingBox.height / 2;
        await component.dragTo(brushAreaLocator, {
            sourcePosition: {x: startX, y},
            targetPosition: {x: endX, y},
        });
        await expect(component.locator('svg').first()).toHaveScreenshot();
    });

    test('Html data labels', async ({mount}) => {
        const chartData = {
            ...xRangeBasicData,
            series: {
                data: xRangeBasicData.series.data.map((s) => ({
                    ...s,
                    dataLabels: {enabled: true, html: true},
                    data: s.data.map((d) => ({
                        ...d,
                        label: `<pre>${String((d as XRangeSeriesData).label)}</pre>`,
                    })),
                })),
            },
        } as ChartData;
        const component = await mount(<ChartTestStory data={chartData} />);
        await expect(component).toHaveScreenshot();
    });
});
