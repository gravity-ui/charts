import React from 'react';

import {expect, test} from '@playwright/experimental-ct-react';

import BarLabelPlacementExample from '../../docs/examples/src/charts/data-labels/bar-placement';
import {ChartTestStory} from '../../playwright/components/ChartTestStory';
import type {ChartData} from '../types';

import {BarYFormatterTestStory} from './components/BarYFormatterTestStory';
import {dragElementByCalculatedPosition, getLocatorBoundingBox} from './utils';

for (const type of ['bar-x', 'bar-y'] as const) {
    for (const stacking of ['percent', 'normal'] as const) {
        for (const outsideOnly of [false, true]) {
            test(`${type} ${stacking} stack with ${outsideOnly ? 'outside-only' : 'auto'} placement`, async ({
                mount,
            }) => {
                const vertical = type === 'bar-x';
                const percent = stacking === 'percent';
                const html = percent || (outsideOnly && !vertical);
                const values = percent ? [20, 80] : [20, -20, 30, -30];
                const axis = {min: percent ? 0 : -100, max: 100};
                const category = {type: 'category' as const, categories: ['A']};
                const data: ChartData = {
                    legend: {enabled: false},
                    xAxis: vertical ? category : axis,
                    yAxis: [vertical ? axis : category],
                    series: {
                        data: values.map((value) => ({
                            type,
                            name: String(value),
                            stacking,
                            data: [vertical ? {x: 'A', y: value} : {x: value, y: 'A'}],
                            dataLabels: {
                                enabled: true,
                                html,
                                placement: outsideOnly ? ['outside'] : 'auto',
                                placementFallback: percent && outsideOnly ? 'hide' : 'show',
                                allowOverlap: true,
                                padding: 5,
                            },
                        })),
                    },
                };
                const component = await mount(<ChartTestStory data={data} />);
                const bars = component.locator(`.gcharts-${type}__segment`);
                const labels = component.locator(
                    html ? '.gcharts-chart__html-layer-item' : `.gcharts-${type}__label`,
                );
                // A percent stack fills the plot, so its outermost outside label cannot fit.
                const labelCount = percent && outsideOnly ? values.length - 1 : values.length;
                await expect(bars).toHaveCount(values.length);
                await expect(labels).toHaveCount(labelCount);
                for (let index = 0; index < labelCount; index++) {
                    const bar = await getLocatorBoundingBox(bars.nth(index));
                    const label = await getLocatorBoundingBox(
                        labels.filter({hasText: new RegExp(`^${values[index]}$`)}),
                    );
                    if (!outsideOnly && (percent || index < 2)) {
                        expect(label.x).toBeGreaterThanOrEqual(bar.x);
                        expect(label.y).toBeGreaterThanOrEqual(bar.y);
                        expect(label.x + label.width).toBeLessThanOrEqual(bar.x + bar.width);
                        expect(label.y + label.height).toBeLessThanOrEqual(bar.y + bar.height);
                    } else if (vertical) {
                        if (values[index] > 0) {
                            expect(label.y + label.height).toBeLessThanOrEqual(bar.y - 4);
                        } else {
                            expect(label.y).toBeGreaterThanOrEqual(bar.y + bar.height + 4);
                        }
                    } else if (values[index] > 0) {
                        expect(label.x).toBeGreaterThanOrEqual(bar.x + bar.width + 4);
                    } else {
                        expect(label.x + label.width).toBeLessThanOrEqual(bar.x - 4);
                    }
                }
            });
        }
    }
}

test('bar-y fits each outside label at its own bar end', async ({mount}) => {
    const shortBarLabel = 'A much wider label on the short bar';
    const data = (placement?: ['outside']): ChartData => ({
        chart: {margin: {top: 0, right: 0, bottom: 0, left: 0}},
        legend: {enabled: false},
        xAxis: {min: 0, padding: {max: 0}, visible: false},
        yAxis: [{type: 'category', categories: ['A', 'B'], visible: false}],
        series: {
            data: [
                {
                    type: 'bar-y',
                    name: 'Orders',
                    data: [
                        {x: 10, y: 'A', label: shortBarLabel},
                        {x: 100, y: 'B', label: '100'},
                    ],
                    dataLabels: {enabled: true, placement, placementFallback: 'hide'},
                },
            ],
        },
    });
    let readyCount = 0;
    const onRender = () => readyCount++;
    const component = await mount(<ChartTestStory data={data()} onRender={onRender} />);
    const bars = component.locator('.gcharts-bar-y__segment');
    const labels = component.locator('.gcharts-bar-y__label');
    await expect.poll(() => readyCount).toBeGreaterThan(0);
    await expect(labels).toHaveCount(2);
    const defaultBar = await getLocatorBoundingBox(bars.nth(1));
    const previousCount = readyCount;
    await component.update(<ChartTestStory data={data(['outside'])} onRender={onRender} />);
    await expect.poll(() => readyCount).toBeGreaterThan(previousCount);
    await expect(labels).toHaveCount(2);
    const bar = await getLocatorBoundingBox(bars.nth(1));
    const label = await getLocatorBoundingBox(labels.filter({hasText: /^100$/}));
    const plot = await getLocatorBoundingBox(component.locator('svg').first());
    expect(bar.width).toBeCloseTo(defaultBar.width);
    expect(label.x).toBeGreaterThanOrEqual(bar.x + bar.width + 6);
    expect(label.x + label.width).toBeCloseTo(plot.x + plot.width, 0);
});

test('bar-y placement hides fully clipped stack segments regardless of fallback', async ({
    mount,
}) => {
    const data: ChartData = {
        legend: {enabled: false},
        xAxis: {min: 500, max: 1000},
        yAxis: [{type: 'category', categories: ['A']}],
        series: {
            data: [100, 900].map((value) => ({
                type: 'bar-y',
                name: String(value),
                stacking: 'normal',
                data: [{x: value, y: 'A'}],
                dataLabels: {enabled: true, placement: 'auto'},
            })),
        },
    };
    const component = await mount(<ChartTestStory data={data} />);
    const labels = component.locator('.gcharts-bar-y__label');
    await expect(labels).toHaveCount(1);
    await expect(labels).toHaveText('900');
    const bar = await getLocatorBoundingBox(component.locator('.gcharts-bar-y__segment').nth(1));
    const label = await getLocatorBoundingBox(labels);
    expect(label.x).toBeGreaterThan(bar.x);
    expect(label.x + label.width).toBeLessThan(bar.x + bar.width);
});

test('negative bar labels keep padding from the painted border', async ({mount}) => {
    const data = (placement: 'outside' | 'inside-end'): ChartData => ({
        legend: {enabled: false},
        xAxis: {min: -100, max: 0},
        yAxis: [{type: 'category', categories: ['A']}],
        series: {
            data: [
                {
                    type: 'bar-y',
                    name: 'Orders',
                    borderWidth: 20,
                    data: [{x: -50, y: 'A'}],
                    dataLabels: {enabled: true, html: true, placement: [placement], padding: 5},
                },
            ],
        },
    });
    const component = await mount(<ChartTestStory data={data('outside')} />);
    const label = component.locator('.gcharts-chart__html-layer-item');
    const border = component.locator('.gcharts-bar-y__segment-border');
    await expect(label).toHaveCount(1);
    const painted = await getLocatorBoundingBox(border);
    const outside = await getLocatorBoundingBox(label);
    expect(outside.x + outside.width).toBeCloseTo(painted.x - 5, 0);
    await component.update(<ChartTestStory data={data('inside-end')} />);
    await expect(async () => {
        expect((await getLocatorBoundingBox(label)).x).toBeCloseTo(painted.x + 5, 0);
    }).toPass();
});

test('reversed percent stacks honor explicit inside-end', async ({mount}) => {
    const data: ChartData = {
        xAxis: {type: 'category', categories: ['A']},
        yAxis: [{min: 0, max: 100, order: 'reverse'}],
        legend: {enabled: false},
        series: {
            data: [20, 80].map((value) => ({
                type: 'bar-x',
                name: String(value),
                stacking: 'percent',
                data: [{x: 'A', y: value}],
                dataLabels: {enabled: true, placement: ['inside-end'], padding: 5},
            })),
        },
    };
    const component = await mount(<ChartTestStory data={data} />);
    const bars = component.locator('.gcharts-bar-x__segment');
    const labels = component.locator('.gcharts-bar-x__label');
    await expect(labels).toHaveCount(2);
    const bar = await getLocatorBoundingBox(bars.nth(0));
    const label = await getLocatorBoundingBox(labels.filter({hasText: '20'}));
    expect(label.y + label.height).toBeCloseTo(bar.y + bar.height - 5, 0);
});

for (const type of ['bar-y', 'bar-x'] as const) {
    const vertical = type === 'bar-x';

    for (const html of [false, true]) {
        test(`${type} ${html ? 'HTML' : 'SVG'} adaptive placement`, async ({mount, page}) => {
            const pointOverride = html && !vertical;
            const data: ChartData = {
                chart: {zoom: {enabled: true, type: 'xy'}},
                xAxis: vertical
                    ? {type: 'category', categories: ['Small', 'Large']}
                    : {
                          min: 0,
                          max: 1082.4,
                          startOnTick: false,
                          endOnTick: false,
                          padding: {max: 0},
                      },
                yAxis: vertical
                    ? [{min: 0, max: 1000, startOnTick: false, endOnTick: false, padding: {max: 0}}]
                    : [{type: 'category', categories: ['Small', 'Large']}],
                legend: {enabled: false},
                tooltip: {enabled: false},
                series: {
                    data: [
                        {
                            type,
                            name: 'Completion',
                            data: (vertical
                                ? [
                                      {x: 'Small', y: 16, label: '1.6%'},
                                      {x: 'Large', y: 984, label: '98.4%'},
                                  ]
                                : [
                                      {x: 16, y: 'Small', label: '1.6%'},
                                      {x: 984, y: 'Large', label: '98.4%'},
                                  ]
                            ).map((point) => ({...point, dataLabels: {enabled: true}})),
                            dataLabels: {
                                enabled: !pointOverride,
                                html,
                                placement: html ? 'auto' : ['outside', 'inside-end'],
                                padding: 5,
                                style: {fontSize: '11px', fontWeight: 'bold'},
                            },
                        },
                    ],
                },
            };
            const component = await mount(
                <ChartTestStory data={data} styles={{width: 300, height: 240}} />,
            );
            const labels = component.locator(
                html ? '.gcharts-chart__html-layer-item' : `.gcharts-${type}__label`,
            );
            const bars = component.locator(`.gcharts-${type}__segment`);
            await expect(labels).toHaveCount(2);
            async function assertPlacement() {
                await expect(async () => {
                    const small = await getLocatorBoundingBox(bars.nth(0));
                    const large = await getLocatorBoundingBox(bars.nth(1));
                    const smallLabel = await getLocatorBoundingBox(
                        labels.filter({hasText: '1.6%'}),
                    );
                    const largeLabel = await getLocatorBoundingBox(
                        labels.filter({hasText: '98.4%'}),
                    );
                    if (vertical) {
                        expect(smallLabel.y + smallLabel.height).toBeLessThanOrEqual(small.y - 4);
                        expect(largeLabel.y).toBeGreaterThanOrEqual(large.y + 4);
                        expect(largeLabel.y + largeLabel.height).toBeLessThan(
                            large.y + large.height,
                        );
                    } else {
                        expect(smallLabel.x).toBeGreaterThanOrEqual(small.x + small.width + 4);
                        expect(largeLabel.x + largeLabel.width).toBeLessThanOrEqual(
                            large.x + large.width - 4,
                        );
                        expect(largeLabel.x).toBeGreaterThan(large.x);
                    }
                }).toPass();
            }
            await assertPlacement();
            if (!html) await expect(component).toHaveScreenshot();
            // Both rendering modes share invalidation; cover each value axis once.
            if (html !== vertical) return;

            // Enlarging the value dimension makes the outside candidate fit.
            await component.update(
                <ChartTestStory
                    data={data}
                    styles={vertical ? {width: 300, height: 2400} : {width: 800, height: 240}}
                />,
            );
            await expect(async () => {
                const bar = await getLocatorBoundingBox(bars.nth(1));
                const label = await getLocatorBoundingBox(labels.filter({hasText: '98.4%'}));
                if (vertical) {
                    expect(label.y + label.height).toBeLessThanOrEqual(bar.y - 4);
                } else {
                    expect(label.x).toBeGreaterThanOrEqual(bar.x + bar.width + 4);
                }
            }).toPass();
            await component.update(
                <ChartTestStory data={data} styles={{width: 300, height: 240}} />,
            );
            await assertPlacement();

            const brush = component.locator('.gcharts-brush');
            const plot = await getLocatorBoundingBox(brush);
            const source = vertical
                ? {x: plot.x + 1, y: plot.y + plot.height * 0.005}
                : {x: plot.x + plot.width * 0.1, y: plot.y + 1};
            const target = vertical
                ? {x: plot.x + plot.width - 1, y: plot.y + plot.height * 0.9}
                : {x: plot.x + plot.width * 0.995, y: plot.y + plot.height - 1};
            await page.mouse.move(source.x, source.y);
            await page.mouse.down();
            await page.mouse.move(target.x, target.y, {steps: 12});
            await page.mouse.up();
            const reset = component.locator('.gcharts-chart__reset-zoom-button');
            await expect(reset).toBeVisible();
            await expect(bars).toHaveCount(1);
            await expect(async () => {
                const bar = await getLocatorBoundingBox(bars);
                const label = await getLocatorBoundingBox(labels.filter({hasText: '98.4%'}));
                if (vertical) {
                    expect(label.y).toBeGreaterThanOrEqual(bar.y + 4);
                    expect(label.y + label.height).toBeLessThanOrEqual(plot.y + plot.height);
                } else {
                    expect(label.x + label.width).toBeLessThanOrEqual(bar.x + bar.width - 4);
                    expect(label.x).toBeGreaterThanOrEqual(plot.x);
                }
            }).toPass();
            await reset.click();
            await expect(reset).toBeHidden();
            await assertPlacement();
        });
    }
}

test('bar placement guide demonstrates both candidates', async ({mount}) => {
    const component = await mount(
        <div style={{width: 420, height: 260}}>
            <BarLabelPlacementExample />
        </div>,
    );
    await expect(component.locator('.gcharts-bar-y__label')).toHaveCount(3);
    await expect(component).toHaveScreenshot();
});

const barYRegressionMargin = {top: 0, right: 0, bottom: 0, left: 0};
const barYRegressionAxes = {
    xAxis: {min: 0, startOnTick: false, endOnTick: false, padding: {max: 0}, visible: false},
    yAxis: [{type: 'category' as const, categories: ['A', 'B'], visible: false}],
};
function fixedWidthLabel(text: string, width: number) {
    return `<span style="display:inline-block;width:${width}px">${text}</span>`;
}
const outsideBarYLabels = {
    enabled: true,
    html: true,
    placement: ['outside'] as ['outside'],
    placementFallback: 'hide' as const,
    padding: 7,
};
const borderedBarYStack: ChartData = {
    chart: {margin: barYRegressionMargin},
    legend: {enabled: false},
    ...barYRegressionAxes,
    series: {
        data: [
            {
                type: 'bar-y',
                name: 'Inner',
                stacking: 'normal',
                borderWidth: 2,
                data: [
                    {x: 20, y: 'A', dataLabels: {enabled: false}},
                    {x: 10, y: 'B', label: fixedWidthLabel('short bar', 100)},
                ],
                dataLabels: outsideBarYLabels,
            },
            {
                type: 'bar-y',
                name: 'End',
                stacking: 'normal',
                borderWidth: 2,
                data: [{x: 80, y: 'A', label: fixedWidthLabel('end label', 55)}],
                dataLabels: outsideBarYLabels,
            },
        ],
    },
};

test('bar-y fits the outside label on a bordered stack', async ({mount}) => {
    const component = await mount(
        <ChartTestStory data={borderedBarYStack} styles={{width: 600, height: 300}} />,
    );
    await expect(component.locator('.gcharts-bar-y__segment')).toHaveCount(3);
    const label = component
        .locator('.gcharts-chart__html-layer-item')
        .filter({hasText: 'end label'});
    await expect(label).toBeVisible({timeout: 1000});
});

test('bar-y slider initially selects the full overview for a bordered stack', async ({mount}) => {
    const data: ChartData = {
        ...borderedBarYStack,
        xAxis: {...borderedBarYStack.xAxis, rangeSlider: {enabled: true, height: 10}},
    };
    const component = await mount(
        <ChartTestStory data={data} styles={{width: 600, height: 300}} />,
    );
    const slider = component.locator('.gcharts-range-slider');
    const overlay = slider.locator('.gcharts-brush .overlay');
    const selection = slider.locator('.gcharts-brush .selection');
    await expect(selection).toBeVisible();
    const [overlayBox, selectionBox] = await Promise.all([
        overlay.boundingBox(),
        selection.boundingBox(),
    ]);
    expect(selectionBox?.x).toBeCloseTo(overlayBox?.x ?? 0, 0);
    expect(selectionBox?.width).toBeCloseTo(overlayBox?.width ?? 0, 0);
    await expect(
        component.locator('.gcharts-chart__html-layer-item').filter({hasText: 'end label'}),
    ).toBeVisible();
});

test('bar-y fits outside labels after expanding the preset slider range to full width', async ({
    mount,
    page,
}) => {
    const data: ChartData = {
        ...borderedBarYStack,
        xAxis: {
            ...borderedBarYStack.xAxis,
            rangeSlider: {enabled: true, height: 10, defaultRange: {size: 30}},
        },
    };
    const component = await mount(
        <ChartTestStory data={data} styles={{width: 600, height: 300}} />,
    );
    const slider = component.locator('.gcharts-range-slider');
    const overlay = await getLocatorBoundingBox(slider.locator('.gcharts-brush .overlay'));
    const selection = slider.locator('.gcharts-brush .selection');
    await expect(selection).toBeVisible();
    expect((await getLocatorBoundingBox(selection)).width).toBeLessThan(overlay.width);

    await dragElementByCalculatedPosition({
        component,
        page,
        selector: '.gcharts-range-slider .gcharts-brush .handle--w',
        getDragOptions: ({boundingBox: {x, y, width, height}}) => ({
            from: [x + width / 2, y + height / 2],
            to: [overlay.x - 10, y + height / 2],
        }),
    });

    await expect(selection).toHaveAttribute('width', String(overlay.width));
    await expect(
        component.locator('.gcharts-chart__html-layer-item').filter({hasText: 'end label'}),
    ).toBeVisible();
});

test('bar-y fits differently sized labels on both ends', async ({mount}) => {
    const data: ChartData = {
        chart: {margin: barYRegressionMargin},
        legend: {enabled: false},
        ...barYRegressionAxes,
        xAxis: {...barYRegressionAxes.xAxis, min: undefined, padding: {max: '100%'}},
        series: {
            data: [
                {
                    type: 'bar-y',
                    name: 'Bars',
                    data: [
                        {x: -10, y: 'A', label: fixedWidthLabel('left label', 55)},
                        {x: 100, y: 'B', label: fixedWidthLabel('right label', 360)},
                    ],
                    dataLabels: outsideBarYLabels,
                },
            ],
        },
    };
    const component = await mount(
        <ChartTestStory data={data} styles={{width: 600, height: 300}} />,
    );
    await expect(component.locator('.gcharts-bar-y__segment')).toHaveCount(2);
    const labels = component.locator('.gcharts-chart__html-layer-item');
    const left = await getLocatorBoundingBox(labels.filter({hasText: 'left label'}));
    const right = await getLocatorBoundingBox(labels.filter({hasText: 'right label'}));
    const firstBar = await getLocatorBoundingBox(
        component.locator('.gcharts-bar-y__segment').first(),
    );
    const lastBar = await getLocatorBoundingBox(
        component.locator('.gcharts-bar-y__segment').last(),
    );
    expect(left.x + left.width).toBeLessThanOrEqual(firstBar.x - 6);
    expect(right.x).toBeGreaterThanOrEqual(lastBar.x + lastBar.width + 6);
});

test('bar-y keeps an exactly fitting outside label visible', async ({mount}) => {
    const data: ChartData = {
        chart: {margin: barYRegressionMargin},
        legend: {enabled: false},
        ...barYRegressionAxes,
        series: {
            data: [
                {
                    type: 'bar-y',
                    name: 'Bars',
                    data: [
                        {x: 10, y: 'A', label: fixedWidthLabel('short bar', 100)},
                        {x: 100, y: 'B', label: fixedWidthLabel('end', 24)},
                    ],
                    dataLabels: outsideBarYLabels,
                },
            ],
        },
    };
    const component = await mount(<ChartTestStory data={data} />);
    await expect(component.locator('.gcharts-bar-y__segment')).toHaveCount(2);
    await expect(
        component.locator('.gcharts-chart__html-layer-item').filter({hasText: /^end$/}),
    ).toBeVisible({timeout: 1000});
});

for (const {title, points} of [
    {title: 'one label', points: [{x: 100, y: 'B', label: fixedWidthLabel('Too wide', 300)}]},
    {
        title: 'a label that would leave little room for data',
        points: [{x: 100, y: 'B', label: fixedWidthLabel('Wide label', 200)}],
    },
    {
        title: 'two labels on opposite ends',
        points: [
            {x: -10, y: 'A', label: fixedWidthLabel('Left', 125)},
            {x: 100, y: 'B', label: fixedWidthLabel('Right', 145)},
        ],
    },
]) {
    test(`bar-y keeps the plot width when ${title} cannot fit`, async ({mount}) => {
        const data: ChartData = {
            chart: {margin: barYRegressionMargin},
            legend: {enabled: false},
            ...barYRegressionAxes,
            xAxis: {...barYRegressionAxes.xAxis, min: undefined},
            series: {
                data: [{type: 'bar-y', name: 'Bar', data: points, dataLabels: outsideBarYLabels}],
            },
        };
        const component = await mount(
            <ChartTestStory data={data} styles={{width: 240, height: 200}} />,
        );
        const bars = component.locator('.gcharts-bar-y__segment');
        await expect(bars).toHaveCount(points.length);
        const widths = await bars.evaluateAll((nodes) =>
            nodes.map((node) => node.getBoundingClientRect().width),
        );
        await expect(component.locator('.gcharts-chart__html-layer-item')).toHaveCount(0);
        expect(widths.reduce((sum, width) => sum + width, 0)).toBeCloseTo(240, 0);
    });
}

test('bar-y preset slider range ends at the visible data maximum', async ({mount}) => {
    const data: ChartData = {
        chart: {margin: barYRegressionMargin},
        legend: {enabled: false},
        ...barYRegressionAxes,
        xAxis: {
            ...barYRegressionAxes.xAxis,
            rangeSlider: {enabled: true, defaultRange: {size: 15}},
        },
        series: {
            data: [
                {
                    type: 'bar-y',
                    name: 'Visible',
                    data: [
                        {x: 10, y: 'A'},
                        {x: 20, y: 'B'},
                    ],
                },
                {type: 'bar-y', name: 'Hidden', visible: false, data: [{x: 200, y: 'B'}]},
            ],
        },
    };
    const component = await mount(
        <ChartTestStory data={data} styles={{width: 400, height: 230}} />,
    );
    const brush = component.locator('.gcharts-range-slider .gcharts-brush');
    const overlay = await getLocatorBoundingBox(brush.locator('.overlay'));
    const selection = await getLocatorBoundingBox(brush.locator('.selection'));
    expect(selection.x - overlay.x).toBeCloseTo(overlay.width * (5 / 200), 0);
    expect(selection.width).toBeCloseTo(overlay.width * (15 / 200), 0);
});

test('bar-y overview fits the stack label after a parallel group is hidden', async ({mount}) => {
    const data: ChartData = {
        chart: {margin: barYRegressionMargin},
        legend: {enabled: true},
        ...barYRegressionAxes,
        xAxis: {...barYRegressionAxes.xAxis, rangeSlider: {enabled: true, height: 24}},
        series: {
            data: [
                {
                    type: 'bar-y',
                    name: 'Inner',
                    stacking: 'normal',
                    stackId: 'main',
                    borderWidth: 3,
                    data: [
                        {x: 20, y: 'A'},
                        {x: 10, y: 'B', label: 'Long label on a short bar'},
                    ],
                    dataLabels: {enabled: true, style: {fontSize: '8px'}},
                },
                {
                    type: 'bar-y',
                    name: 'End',
                    stacking: 'normal',
                    stackId: 'main',
                    borderWidth: 3,
                    data: [{x: 80, y: 'A', label: 'End label'}],
                    dataLabels: {
                        ...outsideBarYLabels,
                        html: false,
                        style: {fontSize: '8px'},
                    },
                },
                {
                    type: 'bar-y',
                    name: 'Parallel',
                    data: [
                        {x: 5, y: 'A'},
                        {x: 7, y: 'B'},
                    ],
                },
            ],
        },
    };
    const component = await mount(
        <ChartTestStory data={data} styles={{width: 500, height: 300}} />,
    );
    const overview = component.locator('.gcharts-range-slider');
    const segments = overview.locator('.gcharts-bar-y__segment');
    const endLabel = overview.locator('.gcharts-bar-y__label').filter({hasText: 'End label'});
    const mainLabel = component
        .locator('.gcharts-chart__content .gcharts-bar-y__label')
        .filter({hasText: 'End label'});
    const brush = overview.locator('.gcharts-brush');
    const overlay = brush.locator('.overlay');
    const selection = brush.locator('.selection');
    await expect(segments).toHaveCount(5);
    await expect(endLabel).toBeVisible();
    await component.update(<ChartTestStory data={data} styles={{width: 350, height: 300}} />);
    await expect(overlay).toHaveAttribute('width', '350');
    await expect(selection).toHaveAttribute('width', '350');
    await expect(mainLabel).toBeVisible();

    await component.getByRole('button', {name: 'Parallel'}).click({modifiers: ['ControlOrMeta']});
    await expect(segments).toHaveCount(3);
    await expect(endLabel).toBeVisible();
    await expect(selection).toHaveAttribute('width', '350');
    await expect(mainLabel).toBeVisible();
});

test('bar-y calculates X tick label rotation after fitting data labels', async ({mount}) => {
    const data: ChartData = {
        chart: {margin: barYRegressionMargin},
        legend: {enabled: false},
        ...barYRegressionAxes,
        xAxis: {
            ...barYRegressionAxes.xAxis,
            visible: true,
            ticks: {values: [0, 20, 40, 60, 80, 100]},
            labels: {style: {fontSize: '13px'}, numberFormat: {postfix: ' units'}},
        },
        series: {
            data: [
                {
                    type: 'bar-y',
                    name: 'Bar',
                    data: [{x: 100, y: 'B', label: 'Bar data label with many letters'}],
                    dataLabels: {enabled: true},
                },
            ],
        },
    };
    const component = await mount(
        <ChartTestStory data={data} styles={{width: 400, height: 260}} />,
    );
    await expect(component.locator('.gcharts-x-axis text')).toHaveText([
        '20 units',
        '40 units',
        '60 units',
        '80 units',
        '100 units',
    ]);
});

test('refreshes formatter output when resizing the chart', async ({mount}) => {
    const component = await mount(<BarYFormatterTestStory wide={false} />);
    const label = component.locator('.gcharts-bar-y__label');
    const bar = component.locator('.gcharts-bar-y__segment');
    await expect(label).toHaveText('Initial label');
    const initial = await getLocatorBoundingBox(bar);
    await component.update(<BarYFormatterTestStory wide />);
    await expect(component.locator('svg').first()).toHaveAttribute('width', '600');
    await expect(label).toHaveText('Updated label with additional details');
    const updated = await getLocatorBoundingBox(bar);
    expect(updated.width / 600).toBeLessThan(initial.width / 400);
});
