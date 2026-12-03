import React from 'react';

import {expect, test} from '@playwright/experimental-ct-react';
import cloneDeep from 'es-toolkit/compat/cloneDeep';
import merge from 'es-toolkit/compat/merge';

import {ChartTestStory} from '../../playwright/components/ChartTestStory';
import {lineTwoYAxisData} from '../__stories__/__data__';
import type {ChartData, DeepPartial} from '../types';

import {dragElementByCalculatedPosition, getLocatorBoundingBox} from './utils';

function getData(args: {basicData: ChartData; extraData?: DeepPartial<ChartData>}): ChartData {
    const {basicData, extraData} = args;
    const data = cloneDeep(basicData);
    const defaults: DeepPartial<ChartData> = {
        chart: {margin: {top: 10, right: 10, bottom: 10, left: 10}},
        legend: {enabled: false},
        title: {text: ''},
        tooltip: {enabled: false},
        xAxis: {
            labels: {enabled: false},
            rangeSlider: {enabled: true},
            title: {text: ''},
            type: 'datetime',
        },
        yAxis: [{title: {text: ''}}, {title: {text: ''}}],
    };
    merge(data, defaults, extraData);

    return data;
}

test.describe('Range slider - Zoom', () => {
    test('Sync slider and zoom X', async ({mount, page}) => {
        const data = getData({
            basicData: lineTwoYAxisData,
            extraData: {chart: {zoom: {enabled: true, type: 'x'}}},
        });
        const component = await mount(<ChartTestStory data={data} />);
        await expect(component).toHaveScreenshot();

        // Zoom chart
        await dragElementByCalculatedPosition({
            component,
            page,
            selector: '.gcharts-chart__content .gcharts-brush .overlay',
            getDragOptions: ({boundingBox}) => {
                const startX = boundingBox.x + boundingBox.width * 0.25;
                const endX = boundingBox.x + boundingBox.width * 0.75;
                const y = boundingBox.y + boundingBox.height / 2;

                return {from: [startX, y], to: [endX, y]};
            },
        });
        await expect(component).toHaveScreenshot();

        // Drag range slider selection to the right
        await dragElementByCalculatedPosition({
            component,
            page,
            selector: '.gcharts-range-slider .gcharts-brush .selection',
            getDragOptions: ({boundingBox}) => {
                const startX = boundingBox.x + boundingBox.width * 0.5;
                const endX = boundingBox.x + boundingBox.width * 0.75;
                const y = boundingBox.y + boundingBox.height / 2;

                return {from: [startX, y], to: [endX, y]};
            },
        });
        await expect(component).toHaveScreenshot();
    });

    test('reset restores the preset window when outside labels extend the overview', async ({
        mount,
        page,
    }) => {
        const label = '<span style="display:inline-block;width:100px">Bar label</span>';
        const data: ChartData = {
            chart: {
                margin: {top: 0, right: 0, bottom: 0, left: 0},
                zoom: {enabled: true, type: 'y'},
            },
            legend: {enabled: false},
            xAxis: {
                min: 0,
                startOnTick: false,
                endOnTick: false,
                visible: false,
                rangeSlider: {enabled: true, defaultRange: {size: 30}},
            },
            yAxis: [{type: 'category', categories: ['A', 'B'], visible: false}],
            series: {
                data: [
                    {
                        type: 'bar-y',
                        name: 'Bar',
                        data: [
                            {x: 100, y: 'A', label},
                            {x: 100, y: 'B', label},
                        ],
                        dataLabels: {enabled: true, html: true, placement: ['outside']},
                    },
                ],
            },
        };
        const component = await mount(
            <ChartTestStory data={data} styles={{width: 400, height: 240}} />,
        );
        const bars = component.locator('.gcharts-chart__content .gcharts-bar-y__segment');
        const selection = component.locator('.gcharts-range-slider .gcharts-brush .selection');
        await expect(bars).toHaveCount(2);
        const initial = await getLocatorBoundingBox(selection);

        await dragElementByCalculatedPosition({
            component,
            page,
            selector: '.gcharts-chart__content .gcharts-brush .overlay',
            getDragOptions: ({boundingBox: {x, y, width, height}}) => ({
                from: [x + width * 0.5, y + height * 0.15],
                to: [x + width * 0.5, y + height * 0.45],
            }),
        });
        const reset = component.locator('.gcharts-chart__reset-zoom-button');
        await reset.click();
        await expect(reset).toBeHidden();
        await expect.poll(async () => (await selection.boundingBox())?.x).toBeCloseTo(initial.x, 0);
        expect((await getLocatorBoundingBox(selection)).width).toBeCloseTo(initial.width, 0);
        await expect(bars).toHaveCount(2);
    });
});
