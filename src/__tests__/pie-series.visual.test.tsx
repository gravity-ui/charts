import React from 'react';

import {expect, test} from '@playwright/experimental-ct-react';
import {median} from 'd3-array';
import cloneDeep from 'es-toolkit/compat/cloneDeep';
import merge from 'es-toolkit/compat/merge';
import range from 'es-toolkit/compat/range';
import set from 'es-toolkit/compat/set';

import {randomString} from '~core/utils';

import {ChartTestStory} from '../../playwright/components/ChartTestStory';
import {
    pieBasicData,
    pieDenseMultilineHtmlLabelsData,
    pieEventLoopLagByHostData,
    pieNullModeSkipData,
    pieNullModeZeroData,
    piePlaygroundData,
} from '../__stories__/__data__';
import type {ChartData, PieSeries} from '../types';

import {getLocatorBoundingBox} from './utils';

function getModifiedData(data: ChartData, pieSeries: Partial<PieSeries>) {
    const resultData = merge({}, data);
    merge(resultData.series.data[0], pieSeries);

    return resultData;
}

test.describe('Pie series', () => {
    test('Basic', async ({mount}) => {
        const component = await mount(<ChartTestStory data={pieBasicData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    for (const html of [true, false]) {
        test(`inactive ${html ? 'HTML' : 'SVG'} labels and connectors across two pies`, async ({
            mount,
            page,
        }) => {
            const data: ChartData = {
                legend: {enabled: false},
                series: {
                    data: ['25%', '75%'].map((x, index) => ({
                        type: 'pie',
                        center: [x, '50%'],
                        radius: 60,
                        dataLabels: {enabled: true, html},
                        data: [
                            {name: `Pie ${index + 1} A`, value: 1, opacity: 0.4},
                            {name: `Pie ${index + 1} B`, value: 1},
                        ],
                    })),
                    options: {pie: {states: {inactive: {enabled: true, opacity: 0.25}}}},
                },
            };
            const component = await mount(
                <ChartTestStory data={data} styles={{width: 700, height: 300}} />,
            );
            const labels = component.locator(
                html ? '.gcharts-chart__html-layer-item' : '.gcharts-pie__label',
            );
            await expect(labels).toHaveCount(4);
            const pies = component.locator('.gcharts-pie__item');
            const labelGroups = component.locator('.gcharts-pie__labels > g');
            await expect(pies).toHaveCount(2);
            await expect(labelGroups).toHaveCount(2);

            for (const hoveredIndex of [0, 1]) {
                const segment = await getLocatorBoundingBox(
                    pies.nth(hoveredIndex).locator('.gcharts-pie__segment').first(),
                );
                await page.mouse.move(
                    segment.x + segment.width / 2,
                    segment.y + segment.height / 2,
                );
                await expect(labels.nth(hoveredIndex * 2)).toHaveCSS('opacity', '1');

                const inactiveSegment = pies
                    .nth(1 - hoveredIndex)
                    .locator('.gcharts-pie__segment')
                    .first();
                await expect(inactiveSegment).toHaveCSS('opacity', '0.25');
                const inactiveGroup = labelGroups.nth(1 - hoveredIndex);
                const connectors = inactiveGroup.locator('.gcharts-pie__connector');
                await expect(connectors).toHaveCount(2);
                for (const index of [0, 1]) {
                    await expect(labels.nth((1 - hoveredIndex) * 2 + index)).toHaveCSS(
                        'opacity',
                        '0.25',
                    );
                    await expect(connectors.nth(index)).toHaveCSS('opacity', '0.25');
                }

                await page.mouse.move(0, 0);
                await expect(inactiveSegment).toHaveCSS('opacity', '0.4');
                for (const element of await labels
                    .or(labelGroups.locator('.gcharts-pie__connector'))
                    .all()) {
                    await expect(element).toHaveCSS('opacity', '1');
                }
            }
        });
    }

    test('Should render segments with very small fractional values', async ({mount}) => {
        const data: ChartData = {
            series: {
                data: [
                    {
                        type: 'pie',
                        dataLabels: {enabled: true},
                        data: [
                            {name: 'Main', value: 100},
                            // This value and chart size reproduce the narrow range where D3 does
                            // not use its full-circle fallback, but rounding merges the arc endpoints.
                            {name: 'Small', value: 0.000025},
                        ],
                    },
                ],
            },
            legend: {enabled: false},
            tooltip: {enabled: false},
        };
        const component = await mount(
            <ChartTestStory data={data} styles={{width: 592, height: 592}} />,
        );

        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('legend.justifyContent = start', async ({mount}) => {
        const data = cloneDeep(pieBasicData);
        set(data, 'legend.justifyContent', 'start');
        const component = await mount(<ChartTestStory data={data} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Html dataLabels', async ({mount}) => {
        const data: ChartData = {
            series: {
                data: [
                    {
                        type: 'pie',
                        dataLabels: {
                            enabled: true,
                            html: true,
                        },
                        data: [
                            {
                                name: 'One',
                                value: 2.007719752191679,
                                label: '<span style="background: #4fc4b7;color: #fff;padding: 4px;border-radius: 4px;display: inline-block;line-height: normal;">One</span>',
                                color: '#4fc4b7',
                            },
                            {
                                name: 'Two',
                                value: 7.213946843338091,
                                label: '<span style="background: #59abc9;color: #fff;padding: 4px;border-radius: 4px;display: inline-block;line-height: normal;">Two</span>',
                                color: '#59abc9',
                            },
                            {
                                name: 'Three',
                                value: 6.672973787005758,
                                label: '<span style="background: #8ccce3;color: #fff;padding: 4px;border-radius: 4px;display: inline-block;line-height: normal;">Three</span>',
                                color: '#8ccce3',
                            },
                        ],
                    },
                ],
            },
        };
        const component = await mount(<ChartTestStory data={data} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Html dataLabels with overflow', async ({mount}) => {
        const data: ChartData = {
            series: {
                data: [
                    {
                        type: 'pie',
                        dataLabels: {
                            enabled: true,
                            html: true,
                        },
                        data: [
                            {
                                name: '1',
                                label: '<span>Long span with text overflow</span>',
                                value: 1,
                                color: '#4fc4b7',
                            },
                            {
                                name: '2',
                                label: '<div>Long div with text overflow</div>',
                                value: 2,
                                color: '#59abc9',
                            },
                        ],
                    },
                ],
            },
        };
        const component = await mount(
            <ChartTestStory data={data} styles={{width: 200, height: 200}} />,
        );
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Html dataLabels with overflow and chart margin', async ({mount}) => {
        const data: ChartData = {
            chart: {
                margin: {
                    top: 20,
                    left: 20,
                    right: 20,
                    bottom: 20,
                },
            },
            series: {
                data: [
                    {
                        type: 'pie',
                        minRadius: '50%',
                        dataLabels: {
                            enabled: true,
                            html: true,
                        },
                        data: [
                            {
                                name: '1',
                                label: '<span>Long span with text overflow</span>',
                                value: 3,
                                color: '#4fc4b7',
                            },
                            {
                                name: '2',
                                label: '<div>Long div with text overflow</div>',
                                value: 2,
                                color: '#59abc9',
                            },
                        ],
                    },
                ],
            },
        };
        const component = await mount(
            <ChartTestStory data={data} styles={{width: 215, height: 260}} />,
        );
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('With special symbols', async ({mount}) => {
        const data: ChartData = {
            series: {
                data: [
                    {
                        type: 'pie',
                        data: [
                            {name: 'Tom & Jerry', label: 'Tom & Jerry', value: 10},
                            {name: 'Tom &amp; Jerry', label: 'Tom &amp; Jerry', value: 10},
                        ],
                        dataLabels: {enabled: true},
                    },
                ],
            },
            legend: {enabled: true},
            title: {
                text: 'Title: & | &amp;',
            },
        };
        const component = await mount(<ChartTestStory data={data} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test.describe('With limited dimensions', () => {
        const testCases = [
            {
                dimension: 'width',
                styles: {width: '100px'},
                testName: 'With a limited width',
            },
            {
                dimension: 'height',
                styles: {height: '100px'},
                testName: 'With a limited height',
            },
        ] as const;

        for (const testCase of testCases) {
            test(testCase.testName, async ({mount, page}) => {
                const data: ChartData = {...pieBasicData};
                data.series.data[0].dataLabels = {enabled: false};
                data.legend = {enabled: false};
                data.tooltip = {enabled: false};
                data.title = undefined;
                const component = await mount(
                    <ChartTestStory data={data} styles={testCase.styles} />,
                );
                const segment = component.locator('.gcharts-pie__segment').first();
                const segmentBox = await getLocatorBoundingBox(segment);
                await page.mouse.move(
                    Math.round(segmentBox.x + segmentBox.width / 2),
                    Math.round(segmentBox.y + segmentBox.height / 2),
                );
                await expect(component.locator('svg')).toHaveScreenshot();
            });
        }
    });

    test('Should properly handle labels in case of limited width', async ({mount}) => {
        const data: ChartData = {...piePlaygroundData};
        data.legend = {enabled: false};
        const component = await mount(<ChartTestStory data={data} styles={{width: '200px'}} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Should not overlap legend items on narrow width with long names', async ({mount}) => {
        const data: ChartData = {
            legend: {enabled: true},
            series: {
                data: [
                    {
                        type: 'pie',
                        data: [
                            {
                                name: 'eiusmod dolor tempor elit, in amet, sit do adipiscing Lorem ipsum sed consectetur',
                                value: 77,
                            },
                            {
                                name: 'consectetur adipisci ipsum Lorem amet, dolor sit',
                                value: 39,
                            },
                            {
                                name: 'ipsum sit do elit, adipiscing amet, te eiusmod consectetur dolor Lorem sed',
                                value: 32,
                            },
                            {
                                name: 'ipsum amet, adipiscing tempor dolor eiusmod sit inci consectetur Lorem elit, sed do',
                                value: 22,
                            },
                            {
                                name: 'te eiusmod',
                                value: 11,
                            },
                            {
                                name: 'do dolor sit consectetur tempor elit, amet, eiusmod ipsum adipiscing incidi sed Lorem',
                                value: 1,
                            },
                        ],
                    },
                ],
            },
        };
        const component = await mount(<ChartTestStory data={data} styles={{width: '174px'}} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test.describe('Connectors should not intersect with circle', () => {
        const baseData: ChartData = {
            legend: {
                enabled: false,
            },
            series: {
                data: [
                    {
                        type: 'pie',
                        dataLabels: {
                            format: {
                                type: 'number',
                                precision: 2,
                            },
                        },
                        data: range(1, 70).map((i) => {
                            return {
                                name: `Name ${i}`,
                                value: Math.floor(1000 / i),
                            };
                        }),
                    },
                ],
            },
        };

        test('connectorShape=polyline, html=false', async ({mount}) => {
            const data = getModifiedData(baseData, {
                dataLabels: {connectorShape: 'polyline', html: false},
            });
            const component = await mount(<ChartTestStory data={data} />);
            await expect(component.locator('svg')).toHaveScreenshot();
        });

        test('connectorShape=straight-line, html=false', async ({mount}) => {
            const data = getModifiedData(baseData, {
                dataLabels: {connectorShape: 'straight-line', html: false},
            });
            const component = await mount(<ChartTestStory data={data} />);
            await expect(component.locator('svg')).toHaveScreenshot();
        });

        test('connectorShape=polyline, html=true', async ({mount}) => {
            const data = getModifiedData(baseData, {
                dataLabels: {connectorShape: 'polyline', html: true},
            });
            const component = await mount(<ChartTestStory data={data} />);
            await expect(component.locator('svg')).toHaveScreenshot();
        });

        test('connectorShape=straight-line, html=true', async ({mount}) => {
            const data = getModifiedData(baseData, {
                dataLabels: {connectorShape: 'straight-line', html: true},
            });
            const component = await mount(<ChartTestStory data={data} />);
            await expect(component.locator('svg')).toHaveScreenshot();
        });

        test('skips label with invalid connector and continues placement', async ({mount}) => {
            const htmlLabel = (text: string) =>
                `<div style="box-sizing: border-box; width: 28px; height: 52px; border: 1px solid currentColor">${text}</div>`;
            const data: ChartData = {
                legend: {enabled: false},
                series: {
                    data: [
                        {
                            type: 'pie',
                            borderWidth: 0,
                            dataLabels: {
                                html: true,
                                connectorShape: 'straight-line',
                            },
                            data: [
                                {name: 'Small 0', value: 1, label: htmlLabel('X00')},
                                {name: 'Small 1', value: 1, label: htmlLabel('X01')},
                                {name: 'Small 2', value: 1, label: htmlLabel('X02')},
                                {
                                    name: 'Small 3',
                                    value: 1,
                                    label: htmlLabel('X03'),
                                    color: '#D50000',
                                },
                                {name: 'Remainder', value: 356, label: htmlLabel('X99')},
                            ],
                        },
                    ],
                },
            };
            const component = await mount(
                <ChartTestStory data={data} styles={{width: 280, height: 280}} />,
            );
            const labels = component.locator('.gcharts-chart__html-layer-item');

            // X03 hits connector bend >90° while resolving overlap — skip only that label.
            await expect(labels.filter({hasText: 'X03'})).toHaveCount(0);
            await expect(labels.filter({hasText: 'X99'})).toBeVisible();
            await expect(labels.filter({hasText: 'X00'})).toBeVisible();
            await expect(component.locator('.gcharts-chart')).toHaveScreenshot();
        });
    });

    test.describe('Dense multiline HTML dataLabels', () => {
        const segmentCount = pieDenseMultilineHtmlLabelsData.series.data[0].data.length;
        const styles: React.CSSProperties = {width: '280px', height: '280px'};
        const htmlLabels = '.gcharts-chart__html-layer-item';

        test('skips only conflicting labels, subsequent labels still render', async ({mount}) => {
            const component = await mount(
                <ChartTestStory data={pieDenseMultilineHtmlLabelsData} styles={styles} />,
            );
            const labels = component.locator(htmlLabels);
            await expect(labels.first()).toBeVisible();
            const renderedCount = await labels.count();

            // Some labels must be skipped due to overlap on a small pie...
            expect(renderedCount).toBeGreaterThan(0);
            expect(renderedCount).toBeLessThan(segmentCount);
            // ...but placement must continue after a conflict (not stop for the rest of the circle).
            // Late segments from the second half of the series should still be visible.
            await expect(labels.filter({hasText: '512 (B)'}).first()).toBeVisible();
            await expect(labels.filter({hasText: '1024 (B)'}).first()).toBeVisible();

            await expect(component.locator('.gcharts-chart')).toHaveScreenshot();
        });

        test('allowOverlap: true renders all labels', async ({mount}) => {
            const data = getModifiedData(pieDenseMultilineHtmlLabelsData, {
                dataLabels: {allowOverlap: true},
            });
            const component = await mount(<ChartTestStory data={data} styles={styles} />);
            const labels = component.locator(htmlLabels);

            await expect(labels).toHaveCount(segmentCount);
            await expect(component.locator('.gcharts-chart')).toHaveScreenshot();
        });

        test('Labels closing the circle should not overlap the first one', async ({mount}) => {
            const label = (name: string, percent: string, value: string) =>
                `${name}<br/>${percent} ${value}`;
            const data: ChartData = {
                chart: {margin: {bottom: 12}},
                legend: {enabled: true},
                series: {
                    data: [
                        {
                            type: 'pie',
                            borderWidth: 0,
                            dataLabels: {enabled: true, html: true, allowOverlap: false},
                            data: [
                                {
                                    name: '400',
                                    value: 0.3163888888888888,
                                    label: label('400', '4.34%', '0.32'),
                                    color: 'rgb(146,219,0)',
                                },
                                {
                                    name: '401',
                                    value: 0.006666666666666666,
                                    label: label('401', '0.09%', '0.01'),
                                    color: 'rgb(0,146,219)',
                                },
                                {
                                    name: '403',
                                    value: 3.06,
                                    label: label('403', '41.98%', '3.06'),
                                    color: 'rgb(219,183,0)',
                                },
                                {
                                    name: '404',
                                    value: 0.9824999999999999,
                                    label: label('404', '13.48%', '0.98'),
                                    color: 'rgb(219,0,0)',
                                },
                                {
                                    name: '414',
                                    value: 0,
                                    label: label('414', '0.00%', '0.00'),
                                    color: 'rgb(0,219,146)',
                                },
                                {
                                    name: '429',
                                    value: 0.034444444444444486,
                                    label: label('429', '0.47%', '0.03'),
                                    color: 'rgb(37,0,219)',
                                },
                                {
                                    name: '499',
                                    value: 2.8705555555555557,
                                    label: label('499', '39.39%', '2.87'),
                                    color: 'rgb(121,236,50)',
                                },
                                {
                                    name: '500',
                                    value: 0.0019444444444444444,
                                    label: label('500', '0.03%', '0.00'),
                                    color: 'rgb(14,63,103)',
                                },
                                {
                                    name: '503',
                                    value: 0.012222222222222225,
                                    label: label('503', '0.17%', '0.01'),
                                    color: 'rgb(242,231,28)',
                                },
                                {
                                    name: '504',
                                    value: 0.003611111111111111,
                                    label: label('504', '0.05%', '0.00'),
                                    color: 'rgb(121,43,12)',
                                },
                                {
                                    name: '527',
                                    value: 0,
                                    label: label('527', '0.00%', '0.00'),
                                    color: 'rgb(32,223,182)',
                                },
                            ],
                        },
                    ],
                },
            };
            const component = await mount(<ChartTestStory data={data} />);
            const labels = component.locator('.gcharts-chart__html-layer-item');
            await expect(labels.first()).toBeVisible();
            const boxes = await labels.evaluateAll((nodes) =>
                nodes.map((node) => node.getBoundingClientRect()),
            );

            expect(boxes.length).toBeGreaterThan(1);

            // The last segments close the circle and end up next to the very first label,
            // so they have to be checked against it and not only against their predecessor.
            const overlapping = boxes.flatMap((a, i) =>
                boxes.slice(i + 1).filter((b) => {
                    const byX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
                    const byY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);

                    return byX > 0 && byY > 0;
                }),
            );

            expect(overlapping).toHaveLength(0);
            await expect(component.locator('.gcharts-chart')).toHaveScreenshot();
        });
    });

    test.describe('Min radius', () => {
        const baseData: ChartData = {
            legend: {
                enabled: false,
            },
            series: {
                data: [
                    {
                        type: 'pie',
                        dataLabels: {
                            format: {
                                type: 'number',
                                precision: 2,
                            },
                        },
                        data: range(1, 5).map((i) => {
                            return {
                                name: `Name ${i}`,
                                value: Math.floor(1000 / i),
                            };
                        }),
                    },
                ],
            },
        };
        const style: React.CSSProperties = {width: '130px'};

        test('Without minRadius', async ({mount}) => {
            const component = await mount(<ChartTestStory data={baseData} styles={style} />);
            await expect(component.locator('svg')).toHaveScreenshot();
        });

        test('Numeric minRadius', async ({mount}) => {
            const data = getModifiedData(baseData, {minRadius: 40});
            const component = await mount(<ChartTestStory data={data} styles={style} />);
            await expect(component.locator('svg')).toHaveScreenshot();
        });

        test('Pixel minRadius', async ({mount}) => {
            const data = getModifiedData(baseData, {minRadius: '40px'});
            const component = await mount(<ChartTestStory data={data} styles={style} />);
            await expect(component.locator('svg')).toHaveScreenshot();
        });

        test('Percent minRadius', async ({mount}) => {
            const data = getModifiedData(baseData, {minRadius: '70%'});
            const component = await mount(<ChartTestStory data={data} styles={style} />);
            await expect(component.locator('svg')).toHaveScreenshot();
        });

        test('Pixel minRadius, pixel innerRadius', async ({mount}) => {
            const data = getModifiedData(baseData, {minRadius: '40px', innerRadius: '10px'});
            const component = await mount(<ChartTestStory data={data} styles={style} />);
            await expect(component.locator('svg')).toHaveScreenshot();
        });

        test('Pixel minRadius, percent innerRadius', async ({mount}) => {
            const data = getModifiedData(baseData, {minRadius: '40px', innerRadius: '50%'});
            const component = await mount(<ChartTestStory data={data} styles={style} />);
            await expect(component.locator('svg')).toHaveScreenshot();
        });
    });

    test('Donut with small center text', async ({mount}) => {
        const chartData: ChartData = {
            chart: {
                margin: {
                    top: 20,
                    left: 20,
                    right: 20,
                    bottom: 20,
                },
            },
            legend: {
                justifyContent: 'start',
                itemDistance: 24,
                itemStyle: {
                    fontSize: '13px',
                },
                enabled: true,
            },
            series: {
                data: [
                    {
                        type: 'pie',
                        minRadius: '50%',
                        dataLabels: {
                            padding: 10,
                            enabled: true,
                            style: {
                                fontSize: '12px',
                                fontWeight: '500',
                            },
                        },
                        data: [
                            {
                                name: 'Copiers',
                                label: '2198.941644556382',
                                color: '#4DA2F1',
                                value: 2198.941644556382,
                            },
                            {
                                name: 'Machines',
                                label: '1645.5533119035804',
                                color: '#FF3D64',
                                value: 1645.5533119035804,
                            },
                            {
                                name: 'Tables',
                                label: '648.7947784232496',
                                color: '#8AD554',
                                value: 648.7947784232496,
                            },
                            {
                                name: 'Chairs',
                                label: '532.3324250077505',
                                color: '#FFC636',
                                value: 532.3324250077505,
                            },
                            {
                                name: 'Bookcases',
                                label: '503.85963542001286',
                                color: '#FFB9DD',
                                value: 503.85963542001286,
                            },
                            {
                                name: 'Phones',
                                label: '371.211537086253',
                                color: '#84D1EE',
                                value: 371.211537086253,
                            },
                            {
                                name: 'Storage',
                                label: '264.5905536072192',
                                color: '#FF91A1',
                                value: 264.5905536072192,
                            },
                            {
                                name: 'Supplies',
                                label: '245.6501960766943',
                                color: '#54A520',
                                value: 245.6501960766943,
                            },
                            {
                                name: 'Appliances',
                                label: '230.75571087373683',
                                color: '#DB9100',
                                value: 230.75571087373683,
                            },
                            {
                                name: 'Accessories',
                                label: '215.9746056526707',
                                color: '#BA74B3',
                                value: 215.9746056526707,
                            },
                            {
                                name: 'Binders',
                                label: '133.56056045002634',
                                color: '#1F68A9',
                                value: 133.56056045002634,
                            },
                            {
                                name: 'Furnishings',
                                label: '95.82566774339885',
                                color: '#ED65A9',
                                value: 95.82566774339885,
                            },
                            {
                                name: 'Envelopes',
                                label: '64.86772391176599',
                                color: '#0FA08D',
                                value: 64.86772391176599,
                            },
                            {
                                name: 'Paper',
                                label: '57.28409198757506',
                                color: '#FF7E00',
                                value: 57.28409198757506,
                            },
                            {
                                name: 'Labels',
                                label: '34.30305509580361',
                                color: '#E8B0A4',
                                value: 34.30305509580361,
                            },
                            {
                                name: 'Art',
                                label: '34.068834228282',
                                color: '#52A6C5',
                                value: 34.068834228282,
                            },
                            {
                                name: 'Fasteners',
                                label: '13.936774256042622',
                                color: '#BE2443',
                                value: 13.936774256042622,
                            },
                        ],
                        innerRadius: '50%',
                        legend: {
                            symbol: {
                                padding: 8,
                                width: 10,
                                height: 10,
                            },
                        },
                    },
                ],
            },
        };
        const component = await mount(
            <ChartTestStory
                data={chartData}
                styles={{height: 260, width: 250}}
                customShape={{text: '229,86', padding: 36}}
            />,
        );
        await expect(component).toHaveScreenshot();
    });

    test('Transform: scale', async ({mount}) => {
        const chartData: ChartData = {
            series: {
                data: [
                    {
                        type: 'pie',
                        data: [
                            {name: '1', value: 1},
                            {name: '2', value: 2},
                        ],
                    },
                ],
            },
        };
        const component = await mount(
            <ChartTestStory data={chartData} styles={{transform: 'scale(0.5)'}} />,
        );
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Performance @perf', async ({mount}) => {
        test.setTimeout(120_000);

        const items = new Array(1000).fill(null).map(() => ({
            name: randomString(5, '0123456789abcdefghijklmnopqrstuvwxyz'),
            value: 10,
        }));
        const data: ChartData = {
            series: {
                data: [
                    {
                        type: 'pie',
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

        await expect(median(widgetRenderTimes)).toBeLessThan(350);
    });

    test('The shape in the center of the donut should take into account the height of the text', async ({
        mount,
    }) => {
        const chartData: ChartData = {
            series: {
                data: [
                    {
                        type: 'pie',
                        innerRadius: '50%',
                        data: [
                            {name: '1', value: 1},
                            {name: '2', value: 2},
                        ],
                    },
                ],
            },
        };
        const component = await mount(
            <ChartTestStory data={chartData} customShape={{text: 'i', padding: 20}} />,
        );
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('The long text inside the donut should collapse into three dots', async ({mount}) => {
        const chartData: ChartData = {
            series: {
                data: [
                    {
                        type: 'pie',
                        innerRadius: '50%',
                        data: [
                            {name: '1', value: 1},
                            {name: '2', value: 2},
                        ],
                    },
                ],
            },
        };
        const component = await mount(
            <ChartTestStory
                data={chartData}
                customShape={{text: 'On seashore far a green oak towers', minFontSize: 20}}
            />,
        );
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Custom color palette', async ({mount}) => {
        const chartData: ChartData = {
            series: {
                data: [
                    {
                        type: 'pie',
                        data: new Array(5)
                            .fill(null)
                            .map((_, index) => ({name: String(index), value: index + 1})),
                        dataLabels: {enabled: false},
                    },
                ],
            },
            // d3.schemePastel2
            colors: [
                '#b3e2cd',
                '#fdcdac',
                '#cbd5e8',
                '#f4cae4',
                '#e6f5c9',
                '#fff2ae',
                '#f1e2cc',
                '#cccccc',
            ],
        };
        const component = await mount(<ChartTestStory data={chartData} />);
        await expect(component).toHaveScreenshot();
    });

    test('Custom font family', async ({mount}) => {
        const chartData: ChartData = {
            title: {text: 'Chart title'},
            series: {
                data: [
                    {
                        type: 'pie',
                        data: new Array(5)
                            .fill(null)
                            .map((_, index) => ({name: String(index), value: index + 1})),
                    },
                ],
            },
        };

        const component = await mount(
            <ChartTestStory data={chartData} styles={{fontFamily: '"Dancing Script"'}} />,
        );

        await expect(component).toHaveScreenshot();
    });

    test('nullMode=skip', async ({mount}) => {
        const component = await mount(<ChartTestStory data={pieNullModeSkipData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('nullMode=zero', async ({mount}) => {
        const component = await mount(<ChartTestStory data={pieNullModeZeroData} />);
        await expect(component.locator('svg')).toHaveScreenshot();
    });

    test('Event loop lag p99 by host', async ({mount}) => {
        const component = await mount(<ChartTestStory data={pieEventLoopLagByHostData} />);
        await expect(component.locator('.gcharts-chart')).toHaveScreenshot();
    });
});
