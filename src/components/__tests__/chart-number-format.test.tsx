/**
 * @jest-environment jsdom
 */
import React from 'react';

import {act, screen, waitFor, within} from '@testing-library/react';

import * as axisGenerators from '../../core/utils/axis-generators/bottom';
import {FORMAT_UNITS_BYTES} from '../../libs/format-number/presets';
import type {
    ChartData,
    ChartFormats,
    ChartSeries,
    ChartTooltip,
    ChartTooltipRendererArgs,
    ChartYAxis,
    LineSeries,
} from '../../types';
import {Chart, ChartTooltipContent} from '../index';
import type {ChartRef} from '../index';

import {renderChart} from './utils';

const EN_FORMATS: ChartFormats = {number: {lang: 'en'}};

type Lang = 'ru' | 'en';

interface LangCase {
    name: string;
    lang: Lang;
    other: Lang;
    formats?: ChartFormats;
}

const LANG_CASES: LangCase[] = [
    {name: 'Russian by default', lang: 'ru', other: 'en', formats: undefined},
    {name: 'the chart language', lang: 'en', other: 'ru', formats: EN_FORMATS},
];

function getData(args: {formats?: ChartFormats; yAxis?: ChartYAxis[]; yMax?: number}): ChartData {
    const {formats, yAxis, yMax = 3_000_000} = args;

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
        formats,
    };
}

// Testing Library collapses the no-break spaces of Russian digit groups into regular spaces.
const RU_GROUPED = '1 000K';

const LABEL_VALUE = 1234.56;
const EN_LABEL = '1,234.56';
const RU_LABEL = '1 234,56';

interface NumberDataLabels {
    enabled: true;
    format: {type: 'number'; lang?: string};
}

interface DataLabelsCase {
    name: string;
    getLabelsData: (dataLabels: NumberDataLabels) => ChartData;
    labels?: {en: string; ru: string};
}

function labelsCase(
    name: string,
    series: ChartSeries,
    extra?: Omit<ChartData, 'series'>,
): DataLabelsCase {
    return {
        name,
        getLabelsData: (dataLabels) => ({series: {data: [{...series, dataLabels}]}, ...extra}),
    };
}

const XY_DATA = [
    {x: 0, y: LABEL_VALUE},
    {x: 1, y: 0},
];

// One series per data label formatting call site; radar labels show category names only.
const dataLabelsCases: DataLabelsCase[] = [
    labelsCase('line', {type: 'line', name: 'Series', data: XY_DATA}),
    labelsCase('area', {type: 'area', name: 'Series', data: XY_DATA}),
    labelsCase('scatter', {type: 'scatter', name: 'Series', data: XY_DATA}),
    {
        ...labelsCase('area-range', {
            type: 'area-range',
            name: 'Series',
            data: [
                {x: 0, y0: LABEL_VALUE, y1: 2 * LABEL_VALUE},
                {x: 1, y0: 0, y1: 1},
            ],
        }),
        labels: {en: '1,234.56 — 2,469.12', ru: '1 234,56 — 2 469,12'},
    },
    labelsCase('bar-x', {type: 'bar-x', name: 'Series', data: [{x: 0, y: LABEL_VALUE}]}),
    // The X axis is fitted to the outside label, measured before the shapes are prepared.
    labelsCase('bar-y', {type: 'bar-y', name: 'Series', data: [{x: LABEL_VALUE, y: 0}]}),
    labelsCase(
        'waterfall',
        {type: 'waterfall', name: 'Series', data: [{x: 'A', y: LABEL_VALUE}]},
        {xAxis: {type: 'category', categories: ['A']}},
    ),
    labelsCase(
        'x-range',
        {type: 'x-range', name: 'Series', data: [{x0: 0, x1: 100, y: 0, label: LABEL_VALUE}]},
        {yAxis: [{type: 'category', categories: ['A']}]},
    ),
    labelsCase(
        'heatmap',
        {type: 'heatmap', name: 'Series', data: [{x: 0, y: 0, value: LABEL_VALUE}]},
        {
            xAxis: {type: 'category', categories: ['A']},
            yAxis: [{type: 'category', categories: ['B']}],
        },
    ),
    labelsCase('pie', {type: 'pie', data: [{name: 'A', value: LABEL_VALUE}]}),
    labelsCase('funnel', {type: 'funnel', name: 'Series', data: [{name: 'A', value: LABEL_VALUE}]}),
];

// Two lines hovered at the first X value: neither the header nor the values match axis labels.
function getTooltipData(args: {
    chart?: ChartData['chart'];
    formats?: ChartFormats;
    tooltip?: ChartData['tooltip'];
    seriesTooltip?: LineSeries['tooltip'];
    yAxis?: ChartYAxis[];
}): ChartData {
    const {chart, formats, tooltip, seriesTooltip, yAxis} = args;

    return {
        series: {
            data: [
                {
                    type: 'line',
                    name: 'A',
                    tooltip: seriesTooltip,
                    data: [
                        {x: 0.123, y: 1234.5},
                        {x: 1, y: 0},
                    ],
                },
                {
                    type: 'line',
                    name: 'B',
                    data: [
                        {x: 0.123, y: 0.25},
                        {x: 1, y: 0},
                    ],
                },
            ],
        },
        // A linear X axis gives the header a built-in number format.
        xAxis: {type: 'linear'},
        yAxis,
        legend: {enabled: false},
        tooltip: {valueFormat: {type: 'number'}, totals: {enabled: true}, ...tooltip},
        defaultState: {hoveredPosition: {x: 0, y: '50%'}},
        chart,
        formats,
    };
}

const EN_TOOLTIP = {header: '0.123', values: ['1,234.5', '0.25'], total: '1,234.75'};
const RU_TOOLTIP = {header: '0,123', values: ['1 234,5', '0,25'], total: '1 234,75'};

async function expectTooltip(expected: typeof EN_TOOLTIP, absent: typeof EN_TOOLTIP) {
    const rows = within(await screen.findByRole('table'));

    for (const value of expected.values) {
        expect(rows.getByText(value)).toBeDefined();
    }
    for (const value of absent.values) {
        expect(rows.queryByText(value)).toBeNull();
    }
    expect(screen.getByText(expected.header)).toBeDefined();
    expect(screen.queryByText(absent.header)).toBeNull();
    expect(screen.getByText(expected.total)).toBeDefined();
    expect(screen.queryByText(absent.total)).toBeNull();
}

describe('Chart number format', () => {
    beforeEach(() => {
        // Axis ticks are laid out only when text has a measurable size.
        jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
            fillRect: () => undefined,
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
    const AXIS_TICK_LABELS: Record<Lang, string[]> = {
        ru: ['0,5', RU_GROUPED],
        en: ['0.5', '1,000K'],
    };

    test.each(LANG_CASES)('formats axis tick labels in $name', async ({lang, other, formats}) => {
        renderChart(<Chart data={getData({formats})} />);

        const [first, ...rest] = AXIS_TICK_LABELS[lang];
        expect(await screen.findByText(first)).toBeDefined();
        for (const label of rest) {
            expect(screen.getByText(label)).toBeDefined();
        }
        for (const label of AXIS_TICK_LABELS[other]) {
            expect(screen.queryByText(label)).toBeNull();
        }
    });

    test('keeps the language of the axis number format over the chart language', async () => {
        renderChart(
            <Chart
                data={getData({
                    formats: EN_FORMATS,
                    yAxis: [{labels: {numberFormat: {lang: 'ru'}}}],
                })}
            />,
        );

        expect(await screen.findByText(RU_GROUPED)).toBeDefined();
        expect(screen.queryByText('1,000K')).toBeNull();
        // The X axis has no format of its own and follows the chart.
        expect(await screen.findByText('0.5')).toBeDefined();
    });

    const BYTES_LABELS: Record<Lang, string> = {ru: '1,5 КБ', en: '1.5 KB'};

    test.each(LANG_CASES)(
        'resolves localized axis postfixes in $name',
        async ({lang, other, formats}) => {
            renderChart(
                <Chart
                    data={getData({
                        formats,
                        yAxis: [
                            {labels: {numberFormat: {units: FORMAT_UNITS_BYTES, precision: 1}}},
                        ],
                        yMax: 4096,
                    })}
                />,
            );

            expect(await screen.findByText(BYTES_LABELS[lang])).toBeDefined();
            expect(screen.queryByText(BYTES_LABELS[other])).toBeNull();
        },
    );

    describe('data labels', () => {
        test.each(dataLabelsCases)(
            'formats $name data labels in the chart language',
            async ({getLabelsData, labels = {en: EN_LABEL, ru: RU_LABEL}}) => {
                const data: ChartData = {
                    ...getLabelsData({enabled: true, format: {type: 'number'}}),
                    formats: EN_FORMATS,
                };
                const config = JSON.stringify(data);
                renderChart(<Chart data={data} />);

                expect((await screen.findAllByText(labels.en)).length).toBeGreaterThan(0);
                expect(screen.queryAllByText(labels.ru)).toHaveLength(0);
                expect(JSON.stringify(data)).toBe(config);
            },
        );

        test('keeps the language of the data labels format over the chart language', async () => {
            // The line labels go through the shared data label preparation.
            const [{getLabelsData}] = dataLabelsCases;
            const dataLabels: NumberDataLabels = {
                enabled: true,
                format: {type: 'number', lang: 'ru'},
            };
            renderChart(<Chart data={{...getLabelsData(dataLabels), formats: EN_FORMATS}} />);

            expect((await screen.findAllByText(RU_LABEL)).length).toBeGreaterThan(0);
            expect(screen.queryAllByText(EN_LABEL)).toHaveLength(0);
        });

        test('formats stack labels in the chart language, inherited or explicit', async () => {
            renderChart(
                <Chart
                    data={{
                        series: {
                            data: [
                                {
                                    type: 'bar-x',
                                    name: 'A',
                                    stacking: 'normal',
                                    data: [{x: 0, y: 1000}],
                                },
                                // The same stack label format as the one A inherits.
                                {
                                    type: 'bar-x',
                                    name: 'B',
                                    stacking: 'normal',
                                    stackLabels: {format: {type: 'number', lang: 'en'}},
                                    data: [{x: 0, y: 234.56}],
                                },
                            ],
                            options: {
                                'bar-x': {stackLabels: {enabled: true, format: {type: 'number'}}},
                            },
                        },
                        formats: EN_FORMATS,
                    }}
                />,
            );

            expect((await screen.findAllByText(EN_LABEL)).length).toBeGreaterThan(0);
            expect(screen.queryAllByText(RU_LABEL)).toHaveLength(0);
        });

        test('formats scatter cluster labels in the chart language', async () => {
            renderChart(
                <Chart
                    data={{
                        series: {
                            data: [
                                {
                                    type: 'scatter',
                                    name: 'Series',
                                    cluster: {
                                        enabled: true,
                                        dataLabels: {format: {type: 'number', precision: 1}},
                                    },
                                    data: [
                                        {x: 0, y: 0},
                                        {x: 0.01, y: 0.01},
                                        {x: 10, y: 10},
                                    ],
                                },
                            ],
                        },
                        formats: EN_FORMATS,
                    }}
                />,
            );

            expect(await screen.findByText('2.0')).toBeDefined();
            expect(screen.queryByText('2,0')).toBeNull();
        });

        test('formats the labels of two charts in their own languages', async () => {
            const [{getLabelsData}] = dataLabelsCases;
            // Both charts share one format object.
            const dataLabels: NumberDataLabels = {enabled: true, format: {type: 'number'}};
            renderChart(<Chart data={{...getLabelsData(dataLabels), formats: EN_FORMATS}} />);
            renderChart(<Chart data={getLabelsData(dataLabels)} />);

            expect(await screen.findAllByText(EN_LABEL)).toHaveLength(1);
            expect(await screen.findAllByText(RU_LABEL)).toHaveLength(1);
        });
    });

    describe('tooltip', () => {
        const hasPointerEvent = typeof window.PointerEvent !== 'undefined';

        // jsdom has no PointerEvent: the default hover state dispatches one after showing the tooltip.
        beforeAll(() => {
            if (!hasPointerEvent) {
                Object.defineProperty(window, 'PointerEvent', {
                    value: MouseEvent,
                    configurable: true,
                    writable: true,
                });
            }
        });

        afterAll(() => {
            if (!hasPointerEvent) {
                Reflect.deleteProperty(window, 'PointerEvent');
            }
        });

        const TOOLTIPS: Record<Lang, typeof EN_TOOLTIP> = {ru: RU_TOOLTIP, en: EN_TOOLTIP};

        test.each(LANG_CASES)(
            'formats the tooltip header, values and totals in $name',
            async ({lang, other, formats}) => {
                const data = getTooltipData({formats});
                const config = JSON.stringify(data);
                renderChart(<Chart data={data} />);

                await expectTooltip(TOOLTIPS[lang], TOOLTIPS[other]);
                expect(JSON.stringify(data)).toBe(config);
            },
        );

        test('keeps the language of the series tooltip format over the chart language', async () => {
            renderChart(
                <Chart
                    data={getTooltipData({
                        formats: EN_FORMATS,
                        seriesTooltip: {valueFormat: {type: 'number', lang: 'ru'}},
                    })}
                />,
            );

            const rows = within(await screen.findByRole('table'));
            expect(rows.getByText('1 234,5')).toBeDefined();
            expect(rows.queryByText('1,234.5')).toBeNull();
            // The other series, the header and the totals follow the chart.
            expect(rows.getByText(EN_TOOLTIP.values[1])).toBeDefined();
            expect(screen.getByText(EN_TOOLTIP.header)).toBeDefined();
            expect(screen.getByText(EN_TOOLTIP.total)).toBeDefined();
        });

        test.each<{
            name: string;
            yAxis: ChartYAxis[];
            tooltip: ChartData['tooltip'];
            seriesTooltip?: LineSeries['tooltip'];
            value: string;
        }>([
            {
                name: 'the chart-level format over the one inferred from the axis',
                yAxis: [{type: 'linear'}],
                tooltip: {valueFormat: {type: 'number', lang: 'ru', precision: 3}},
                value: '1 234,500',
            },
            {
                name: 'the series format over the chart-level one',
                yAxis: [{type: 'linear'}],
                tooltip: {valueFormat: {type: 'number', lang: 'ru', precision: 3}},
                seriesTooltip: {valueFormat: {type: 'number', precision: 1}},
                value: '1,234.5',
            },
            {
                name: 'the format inferred from the axis without the other two',
                yAxis: [{type: 'datetime'}],
                tooltip: {valueFormat: undefined},
                value: '01.01.70',
            },
        ])('formats a tooltip value with $name', async ({yAxis, tooltip, seriesTooltip, value}) => {
            renderChart(
                <Chart
                    data={getTooltipData({formats: EN_FORMATS, tooltip, seriesTooltip, yAxis})}
                />,
            );

            const [row] = within(await screen.findByRole('table')).getAllByRole('row');
            expect(within(row).getByText(value)).toBeDefined();
        });

        test('formats a custom tooltip spreading its args into ChartTooltipContent like the default one', async () => {
            // Totals are not among the renderer args.
            const renderer = jest.fn((args: ChartTooltipRendererArgs) => (
                <ChartTooltipContent {...args} totals={{enabled: true}} />
            ));
            renderChart(
                <Chart
                    data={getTooltipData({
                        formats: EN_FORMATS,
                        tooltip: {renderer},
                    })}
                />,
            );

            await expectTooltip(EN_TOOLTIP, RU_TOOLTIP);
            expect(renderer).toHaveBeenCalledWith(
                expect.objectContaining({
                    formats: {number: {lang: 'en'}},
                    valueFormat: {type: 'number'},
                }),
            );
        });

        test('applies the chart-level value format to a custom tooltip spreading its args', async () => {
            const getPrecisionData = (renderer?: ChartTooltip['renderer']) =>
                getTooltipData({
                    formats: EN_FORMATS,
                    yAxis: [{type: 'linear'}],
                    tooltip: {valueFormat: {type: 'number', lang: 'ru', precision: 3}, renderer},
                });
            renderChart(<Chart data={getPrecisionData()} />);
            renderChart(
                <Chart
                    data={getPrecisionData((args) => (
                        <ChartTooltipContent {...args} />
                    ))}
                />,
            );

            // The default tooltip and the custom one show the same value.
            await waitFor(() => expect(screen.getAllByRole('table')).toHaveLength(2));
            for (const table of screen.getAllByRole('table')) {
                const [row] = within(table).getAllByRole('row');
                expect(within(row).getByText('1 234,500')).toBeDefined();
            }
        });

        test('passes the chart formats and the tooltip value format to pointermove handlers and the totals callback', async () => {
            const pointermove = jest.fn();
            const aggregation = jest.fn(() => 1234.75);
            renderChart(
                <Chart
                    data={getTooltipData({
                        chart: {events: {pointermove}},
                        formats: EN_FORMATS,
                        tooltip: {totals: {enabled: true, aggregation}},
                    })}
                />,
            );

            // The chart-level tooltip.valueFormat as configured, without the chart language.
            const expectedArgs = expect.objectContaining({
                formats: {number: {lang: 'en'}},
                valueFormat: {type: 'number'},
            });
            expect(await screen.findByText(EN_TOOLTIP.total)).toBeDefined();
            expect(aggregation).toHaveBeenCalledWith(expectedArgs);
            const payloads = pointermove.mock.calls.map(([payload]) => payload).filter(Boolean);
            // One payload from the chart's pointer handler, one from the default hover state.
            expect(payloads).toHaveLength(2);
            for (const payload of payloads) {
                expect(payload).toEqual(expectedArgs);
            }
        });

        test('leaves valueFormat out of the renderer args and pointermove payloads of a chart without one', async () => {
            // A value format set before the spread args stays in effect.
            const renderer = jest.fn((args: ChartTooltipRendererArgs) => (
                <ChartTooltipContent valueFormat={{type: 'number', precision: 3}} {...args} />
            ));
            const pointermove = jest.fn();
            renderChart(
                <Chart
                    data={getTooltipData({
                        chart: {events: {pointermove}},
                        tooltip: {valueFormat: undefined, renderer},
                    })}
                />,
            );

            const [row] = within(await screen.findByRole('table')).getAllByRole('row');
            expect(within(row).getByText('1 234,500')).toBeDefined();
            const payloads = pointermove.mock.calls.map(([payload]) => payload).filter(Boolean);
            expect(payloads).toHaveLength(2);
            for (const args of [...renderer.mock.calls.map(([arg]) => arg), ...payloads]) {
                expect(args).not.toHaveProperty('valueFormat');
            }
        });

        test('formats the tooltips of two charts in their own languages', async () => {
            renderChart(<Chart data={getTooltipData({formats: EN_FORMATS})} />);
            renderChart(<Chart data={getTooltipData({})} />);

            expect(await screen.findAllByText(EN_TOOLTIP.total)).toHaveLength(1);
            expect(await screen.findAllByText(RU_TOOLTIP.total)).toHaveLength(1);
            expect(screen.getAllByText(EN_TOOLTIP.header)).toHaveLength(1);
            expect(screen.getAllByText(RU_TOOLTIP.header)).toHaveLength(1);
        });
    });

    describe('continuous legend', () => {
        beforeEach(() => {
            // The gradient of the continuous legend is drawn on a canvas.
            jest.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(
                'data:image/png;base64,',
            );
        });

        const TICKS: Record<Lang, string> = {ru: '1,2K', en: '1.2K'};

        test.each(LANG_CASES)(
            'formats the ticks in $name and renders them once',
            async ({lang, other, formats}) => {
                const axisBottom = jest.spyOn(axisGenerators, 'axisBottom');
                // The legend axis is the only one with a transparent domain line.
                const getLegendAxisCalls = () =>
                    axisBottom.mock.calls.filter(([args]) => args.domain.color === 'transparent')
                        .length;
                const ref = React.createRef<ChartRef>();
                renderChart(
                    <Chart
                        ref={ref}
                        data={{
                            series: {
                                data: [
                                    {
                                        type: 'bar-x',
                                        name: 'Series',
                                        data: [
                                            {x: 0, y: 0},
                                            {x: 1, y: 1500},
                                        ],
                                    },
                                ],
                            },
                            legend: {
                                enabled: true,
                                type: 'continuous',
                                colorScale: {colors: ['red', 'blue']},
                            },
                            formats,
                        }}
                    />,
                );

                const legend = within(await screen.findByRole('group', {name: 'Legend'}));
                expect(await legend.findByText(TICKS[lang])).toBeDefined();
                expect(legend.queryByText(TICKS[other])).toBeNull();

                // A reflow at the same size completes once the chart, legend included, is ready.
                let ready = false;
                act(() => {
                    ref.current?.reflow({immediate: true}).then(() => {
                        ready = true;
                    });
                });
                await waitFor(() => expect(ready).toBe(true));
                expect(getLegendAxisCalls()).toBe(1);
            },
        );
    });
});
