import React from 'react';

import {expect, test} from '@playwright/experimental-ct-react';

import {ChartTestStory} from '../../playwright/components/ChartTestStory';
import type {ChartData, LinearGradient} from '../types';

import {getLocatorBoundingBox} from './utils';

const defaultMarkerColor = '#3172b4';
const seriesMarkerColor = '#f59f00';
const pointColor = '#2b8a3e';
const pointMarkerColor = '#e8590c';
const clusterColor = '#c2255c';
const hoverColor = '#7048e8';
const hoverBorder = '#123456';
const gradientEndColor = '#0000ff';
const gradient: LinearGradient = {
    type: 'linear-gradient',
    angle: 90,
    stops: [
        {offset: 0, color: '#ff0000'},
        {offset: 1, color: gradientEndColor},
    ],
};

function createCartesianData(
    type: 'line' | 'area' | 'area-range',
    hoverMarkerColor?: string,
): ChartData {
    return {
        legend: {enabled: false},
        xAxis: {type: 'linear', min: -0.5, max: 3.5},
        yAxis: [{min: 0, max: 10}],
        series: {
            options: {
                [type]: {
                    marker: {enabled: true, color: defaultMarkerColor, radius: 5},
                    states: {
                        hover: {
                            marker: {
                                color: hoverMarkerColor,
                                borderColor: hoverBorder,
                                halo: {enabled: true},
                            },
                        },
                    },
                },
            },
            data: [
                {
                    name: 'Series override',
                    color: gradient,
                    marker: {color: seriesMarkerColor},
                    y: 7,
                },
                {name: 'Default marker color', color: '#333333', y: 3},
            ].map(({name, color, marker, y}) => {
                const points = [0, 1, 2, 3].map((x) => ({
                    x,
                    color: marker && x < 2 ? pointColor : undefined,
                    marker: marker && x === 0 ? {color: pointMarkerColor} : undefined,
                }));

                return type === 'area-range'
                    ? {
                          type,
                          name,
                          color,
                          marker,
                          data: points.map((p) => ({...p, y0: y - 1, y1: y})),
                      }
                    : {type, name, color, marker, data: points.map((p) => ({...p, y}))};
            }),
        },
    };
}

test.describe('Marker fill colors', () => {
    test('line: renders white markers with an outline and keeps the tooltip symbol in the line color', async ({
        mount,
        page,
    }) => {
        const lineColor = '#3976b5';
        const data: ChartData = {
            chart: {margin: {top: 16, right: 20, bottom: 12, left: 12}},
            legend: {enabled: false},
            xAxis: {
                type: 'linear',
                min: 0.6,
                max: 5.4,
                ticks: {values: [1, 2, 3, 4, 5]},
                grid: {enabled: false},
            },
            yAxis: [{min: 0, max: 10, ticks: {values: [0, 2, 4, 6, 8, 10]}}],
            series: {
                data: [
                    {
                        type: 'line',
                        name: 'Weekly sales',
                        color: lineColor,
                        lineWidth: 2,
                        marker: {
                            enabled: true,
                            color: '#ffffff',
                            borderColor: lineColor,
                            borderWidth: 2,
                            radius: 5,
                        },
                        data: [3, 6, 5, 7, 8].map((y, index) => ({x: index + 1, y})),
                    },
                ],
            },
        };
        const component = await mount(<ChartTestStory data={data} />);

        const markers = component.locator('.gcharts-marker__symbol[fill="#ffffff"]:visible');
        await expect(markers).toHaveCount(5);
        await expect(component.locator('.gcharts-chart > svg')).toHaveScreenshot(
            'line-marker-fill.png',
        );

        const target = await getLocatorBoundingBox(markers.nth(2));
        await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2);
        const row = page.getByRole('row').filter({hasText: 'Weekly sales'});
        await expect(row.locator('svg path')).toHaveAttribute('stroke', lineColor);
    });

    for (const type of ['line', 'area', 'area-range'] as const) {
        test(`${type}: series color overrides the gradient and hover color overrides the resolved fill`, async ({
            mount,
            page,
        }) => {
            const component = await mount(<ChartTestStory data={createCartesianData(type)} />);
            const plot = component.locator('.gcharts-chart > svg');
            const symbols = component.locator('.gcharts-marker__symbol:visible');
            const boundaries = type === 'area-range' ? 2 : 1;

            await expect(
                symbols.and(component.locator(`[fill="${defaultMarkerColor}"]`)),
            ).toHaveCount(4 * boundaries);
            for (const color of [pointMarkerColor, pointColor]) {
                await expect(symbols.and(component.locator(`[fill="${color}"]`))).toHaveCount(
                    boundaries,
                );
            }

            const seriesMarker = symbols.and(component.locator(`[fill="${seriesMarkerColor}"]`));
            await expect(seriesMarker).toHaveCount(2 * boundaries);
            const target = await getLocatorBoundingBox(seriesMarker.last());
            const svg = await getLocatorBoundingBox(plot);
            const hovered = symbols.and(component.locator(`[stroke="${hoverBorder}"]`));
            const halo = component.locator(`.gcharts-marker__halo[fill="${hoverColor}"]:visible`);
            const moveToMarker = () =>
                page.mouse.move(target.x + target.width / 2, target.y + target.height / 2);
            const moveOutside = () =>
                page.mouse.move(svg.x + svg.width + 10, svg.y + svg.height + 10);

            await moveToMarker();
            await expect(hovered.and(seriesMarker)).toHaveCount(boundaries);
            const row = page.getByRole('row').filter({hasText: 'Series override'});
            await expect(row.locator('svg path')).toHaveAttribute(
                type === 'line' ? 'stroke' : 'fill',
                gradientEndColor,
            );
            await moveOutside();
            await expect(hovered).toHaveCount(0);

            await component.update(<ChartTestStory data={createCartesianData(type, hoverColor)} />);
            // The update renders asynchronously and resets hover applied to the previous render.
            await expect(async () => {
                await moveOutside();
                await moveToMarker();
                await expect(hovered.and(component.locator(`[fill="${hoverColor}"]`))).toHaveCount(
                    2 * boundaries,
                    {timeout: 1000},
                );
            }).toPass();
            await expect(hovered).toHaveCount(2 * boundaries);
            await expect(halo).toHaveCount(2 * boundaries);
            await moveOutside();
            await expect(hovered).toHaveCount(0);
            await expect(halo).toHaveCount(0);
        });
    }

    for (const type of ['radar', 'scatter'] as const) {
        test(`${type}: hover fill applies to the symbol and halo and restores on exit`, async ({
            mount,
            page,
        }) => {
            const data: ChartData = {
                legend: {enabled: false},
                ...(type === 'scatter' && {
                    xAxis: {type: 'linear', min: -0.5, max: 2.5},
                    yAxis: [{min: 0, max: 4}],
                }),
                series: {
                    options: {
                        [type]: {
                            ...(type === 'radar' && {marker: {color: defaultMarkerColor}}),
                            states: {
                                hover: {marker: {color: hoverColor, halo: {enabled: true}}},
                            },
                        },
                    },
                    data:
                        type === 'radar'
                            ? [
                                  {
                                      type,
                                      color: '#333333',
                                      marker: {color: seriesMarkerColor, radius: 5},
                                      dataLabels: {enabled: false},
                                      categories: ['A', 'B', 'C'].map((key) => ({
                                          key,
                                          maxValue: 10,
                                      })),
                                      data: [
                                          {value: 5, color: ''},
                                          {value: 6, color: pointColor},
                                          {value: 7},
                                      ],
                                  },
                              ]
                            : [
                                  {
                                      type,
                                      name: 'Scatter',
                                      cluster: {enabled: true, marker: {color: clusterColor}},
                                      data: [
                                          {x: 0, y: 1},
                                          {x: 0, y: 1},
                                          {x: 1, y: 2, color: pointColor},
                                          {x: 2, y: 1},
                                      ],
                                  },
                              ],
                },
            };
            const component = await mount(<ChartTestStory data={data} />);
            const plot = component.locator('.gcharts-chart > svg');
            const symbols = component.locator('.gcharts-marker__symbol:visible');
            const originalColors = type === 'radar' ? [pointColor] : [pointColor, clusterColor];
            const svg = await getLocatorBoundingBox(plot);
            const hovered = symbols.and(component.locator(`[fill="${hoverColor}"]`));
            const halo = component.locator(`.gcharts-marker__halo[fill="${hoverColor}"]:visible`);

            if (type === 'radar') {
                await expect(
                    symbols.and(component.locator(`[fill="${seriesMarkerColor}"]`)),
                ).toHaveCount(2);
            }
            for (const originalColor of originalColors) {
                const normal = symbols.and(component.locator(`[fill="${originalColor}"]`));
                await expect(normal).toHaveCount(1);

                const target = await getLocatorBoundingBox(normal);
                await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2);
                await expect(hovered).toHaveCount(1);
                await expect(halo).toHaveCount(1);
                await page.mouse.move(svg.x + svg.width + 10, svg.y + svg.height + 10);
                await expect(normal).toHaveCount(1);
            }
        });
    }
});
