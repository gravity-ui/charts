/**
 * @jest-environment jsdom
 */
import React from 'react';

import {screen} from '@testing-library/react';

import {FORMAT_UNITS_BYTES} from '../../libs/format-number/presets';
import type {ChartData, ChartYAxis} from '../../types';
import {Chart} from '../index';

import {renderChart} from './utils';

function getData(args: {
    chart?: ChartData['chart'];
    yAxis?: ChartYAxis[];
    yMax?: number;
}): ChartData {
    const {chart, yAxis, yMax = 3_000_000} = args;

    return {
        series: {
            data: [
                {
                    type: 'line',
                    name: 'Series',
                    data: [
                        {x: 0, y: 0},
                        {x: 1, y: yMax},
                    ],
                },
            ],
        },
        yAxis,
        chart,
    };
}

// Testing Library collapses the no-break spaces of Russian digit groups into regular spaces.
const RU_GROUPED = '1 000K';

describe('Chart number format', () => {
    beforeEach(() => {
        // Axis ticks are laid out only when text has a measurable size.
        jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
            measureText: (text: string) => ({
                width: text.length * 6,
                fontBoundingBoxAscent: 10,
                fontBoundingBoxDescent: 2,
                actualBoundingBoxLeft: 0,
                actualBoundingBoxRight: text.length * 6,
            }),
        } as unknown as CanvasRenderingContext2D);
    });

    afterEach(() => {
        jest.restoreAllMocks();
        document.body.innerHTML = '';
    });

    // The X axis shows the decimal separator, the Y axis digit groups with the default units.
    test.each([
        {
            name: 'Russian by default',
            chart: undefined,
            labels: ['0,5', RU_GROUPED],
            absent: ['0.5', '1,000K'],
        },
        {
            name: 'the chart language',
            chart: {numberFormat: {lang: 'en'}},
            labels: ['0.5', '1,000K'],
            absent: ['0,5', RU_GROUPED],
        },
    ])('formats axis tick labels in $name', async ({chart, labels, absent}) => {
        renderChart(<Chart data={getData({chart})} />);

        expect(await screen.findByText(labels[0])).toBeDefined();
        for (const label of labels) {
            expect(screen.getByText(label)).toBeDefined();
        }
        for (const label of absent) {
            expect(screen.queryByText(label)).toBeNull();
        }
    });

    test('keeps the language of the axis number format over the chart language', async () => {
        renderChart(
            <Chart
                data={getData({
                    chart: {numberFormat: {lang: 'en'}},
                    yAxis: [{labels: {numberFormat: {lang: 'ru'}}}],
                })}
            />,
        );

        expect(await screen.findByText(RU_GROUPED)).toBeDefined();
        expect(screen.queryByText('1,000K')).toBeNull();
        // The X axis has no format of its own and follows the chart.
        expect(screen.getByText('0.5')).toBeDefined();
    });

    test.each([
        {name: 'Russian by default', chart: undefined, label: '1,5 КБ', other: '1.5 KB'},
        {
            name: 'the chart language',
            chart: {numberFormat: {lang: 'en'}},
            label: '1.5 KB',
            other: '1,5 КБ',
        },
    ])('resolves localized axis postfixes in $name', async ({chart, label, other}) => {
        renderChart(
            <Chart
                data={getData({
                    chart,
                    yAxis: [{labels: {numberFormat: {units: FORMAT_UNITS_BYTES, precision: 1}}}],
                    yMax: 4096,
                })}
            />,
        );

        expect(await screen.findByText(label)).toBeDefined();
        expect(screen.queryByText(other)).toBeNull();
    });
});
