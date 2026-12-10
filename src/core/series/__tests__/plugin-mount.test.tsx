/** @jest-environment jsdom */ // eslint-disable-line jsdoc/check-tag-names

/* eslint-disable testing-library/no-container, testing-library/no-node-access -- Inspect plugin-owned SVG geometry and cleanup. */
import React from 'react';

import {act, fireEvent, screen, waitFor} from '@testing-library/react';

import {Chart} from '../../../components';
import type {ChartRef} from '../../../components';
import {renderChart} from '../../../components/__tests__/utils';
import type {ChartApi, ChartData, ChartInteractionItem, ChartSeries} from '../../../types';
import * as svgHitTest from '../../utils/svg-hit-test';
import {registerSeriesPlugin} from '../seriesRegistry';

import {samplePlugin, sampleShapesPlugin} from './fixtures/custom-plugin';
import type {SampleSeries} from './fixtures/custom-plugin';

const first = {at: 10, amount: 20, caption: 'Ordered units'};
const second = {at: 60, amount: 70, caption: 'Returned units'};
const series: SampleSeries[] = [
    {type: 'test-sample', name: 'Orders', legend: {groupId: 'orders'}, data: [first]},
    {type: 'test-sample', name: 'Returns', legend: {groupId: 'returns'}, data: [second]},
];
let api: ChartApi | undefined;
let data: ChartData;

beforeEach(() => {
    api = undefined;
    data = {
        chart: {
            margin: {top: 0, bottom: 0, left: 0, right: 0},
            events: {
                clickMode: 'plot',
                click: ({chart}) => {
                    api = chart;
                },
            },
        },
        legend: {enabled: false},
        // The host's public config union does not include the test plugin.
        series: {data: series as unknown as ChartSeries[]},
    };
});
afterEach(() => jest.restoreAllMocks());

test('a grouped plugin without a tooltip provides click targets and cleans up', async () => {
    const plugin = {
        ...samplePlugin,
        series: {...samplePlugin.series, optionsDefaults: undefined},
        layers: {...samplePlugin.layers, getKey: undefined},
        tooltip: undefined,
    };
    registerSeriesPlugin(plugin);
    let hit: ChartInteractionItem | undefined;
    data = {
        ...data,
        chart: {
            ...data.chart,
            events: {
                clickMode: 'plot',
                click: ({chart, targets}) => {
                    api = chart;
                    hit = targets?.[0];
                },
            },
        },
    };
    // jsdom does not implement SVG hit testing. Keep the chart's click and layer lookup intact.
    jest.spyOn(svgHitTest, 'createSvgHitTest').mockImplementation(
        (_svg, [x, y]) =>
            (element) =>
                Number(element.getAttribute('cx')) === x &&
                Number(element.getAttribute('cy')) === y,
    );
    const plots = new Set<SVGGElement>();
    const {render: drawShapes} = plugin.layers;
    jest.spyOn(plugin.layers, 'render').mockImplementation((args) => {
        plots.add(args.plot);
        return drawShapes(args);
    });

    const onReady = jest.fn();
    const {container, unmount} = renderChart(<Chart data={data} onReady={onReady} />);
    await waitFor(() => expect(onReady).toHaveBeenCalled());
    expect(plots.size).toBe(1);
    const svg = container.querySelector('svg');
    if (!svg) throw new Error('Chart SVG is missing');
    fireEvent.click(svg, {clientX: 10, clientY: 20});
    expect(hit?.point).toBe(first);
    expect(api?.getClosest([10, 20])?.point).toBe(first);
    expect(api?.getClosest([10, 20], {mode: 'tooltip'})).toBeNull();
    const firstId = hit?.series.id;

    fireEvent.click(svg, {clientX: 60, clientY: 70});
    expect(hit?.point).toBe(second);
    expect(hit?.series.id).not.toBe(firstId);

    unmount();
    expect([...plots].every((plot) => plot.childElementCount === 0)).toBe(true);
    expect(api?.getClosest([10, 20])).toBeNull();
});

test('a custom plugin follows legend, data and size updates in a mixed chart', async () => {
    jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
        measureText: (text: string) => ({
            width: text.length * 6,
            fontBoundingBoxAscent: 10,
            fontBoundingBoxDescent: 2,
            actualBoundingBoxLeft: 0,
            actualBoundingBoxRight: text.length * 6,
        }),
    } as CanvasRenderingContext2D);
    registerSeriesPlugin(samplePlugin);
    const validate = jest.spyOn(samplePlugin.series, 'validate');
    data = {
        ...data,
        legend: {enabled: true, position: 'bottom'},
        xAxis: {min: 0, max: 100},
        yAxis: [{min: 0, max: 100}],
        series: {
            data: [
                series[0],
                {type: 'line', name: 'Context', data: [{x: 90, y: 90}]},
                series[1],
            ] as unknown as ChartSeries[],
        },
    };
    const ref = React.createRef<ChartRef>();
    const view = renderChart(<Chart ref={ref} data={data} />);
    await waitFor(() =>
        expect(view.container.querySelectorAll('.gcharts-test-sample circle')).toHaveLength(2),
    );
    expect(validate).toHaveBeenCalledWith(
        expect.objectContaining({series: series[0], allSeries: data.series.data}),
    );
    const svg = view.container.querySelector('svg');
    if (!svg || !ref.current) throw new Error('Chart is missing');
    const chart = ref.current;
    fireEvent(svg, new MouseEvent('pointermove', {bubbles: true, clientX: 50, clientY: 20}));
    await screen.findByText(first.caption);
    fireEvent.click(svg, {clientX: 50, clientY: 20});
    expect(api?.getClosest([14, 20])?.point).toBe(first);
    expect(api?.getClosest([14, 20], {mode: 'tooltip'})?.point).toBe(first);
    fireEvent.click(screen.getByText('Orders'), {metaKey: true, ctrlKey: true});
    await waitFor(() =>
        expect(view.container.querySelectorAll('.gcharts-test-sample circle')).toHaveLength(1),
    );
    await waitFor(() => expect(api?.getClosest([14, 20])?.point).toBe(second));
    fireEvent.click(screen.getByText('Orders'), {metaKey: true, ctrlKey: true});
    await waitFor(() =>
        expect(view.container.querySelectorAll('.gcharts-test-sample circle')).toHaveLength(2),
    );

    const point = {at: 30, amount: 20, caption: 'Updated units'};
    const next: ChartData = {
        ...data,
        series: {
            data: [
                {...series[0], data: [point]},
                ...data.series.data.slice(1),
            ] as unknown as ChartSeries[],
        },
    };
    view.rerender(<Chart ref={ref} data={next} />);
    await waitFor(() => expect(api?.getClosest([34, 20])?.point).toBe(point));
    fireEvent(svg, new MouseEvent('pointermove', {bubbles: true, clientX: 50, clientY: 20}));
    await screen.findByText(point.caption);
    expect(
        Array.from(view.container.querySelectorAll('.gcharts-test-sample circle'), (circle) =>
            circle.getAttribute('cx'),
        ),
    ).toEqual(['34', '64']);

    let completion!: Promise<void>;
    Object.defineProperty(view.container, 'clientWidth', {value: 0, configurable: true});
    await act(async () => {
        completion = chart.reflow({immediate: true});
        await expect(completion).rejects.toThrow('zero size');
    });
    await waitFor(() => expect(api?.getClosest([34, 20])).toBeNull());
    Object.defineProperty(view.container, 'clientWidth', {value: 600, configurable: true});
    await act(async () => {
        completion = chart.reflow({immediate: true});
    });
    await waitFor(() => expect(api?.getClosest([34, 20])?.point).toBe(point));
    await completion;

    jest.spyOn(console, 'error').mockImplementation(() => {});
    data = {
        ...data,
        series: {
            data: [{...series[0], data: [{...first, amount: NaN}]}] as unknown as ChartSeries[],
        },
    };
    expect(() => view.rerender(<Chart data={data} />)).toThrow('Sample positions must be finite');
    view.unmount();
    expect(api?.getClosest([34, 20])).toBeNull();
});

test('core renders HTML labels when the plugin has no private geometry', async () => {
    jest.spyOn(sampleShapesPlugin.layers, 'prepareData').mockImplementation((args) => ({
        renderData: {
            shapes: [],
            markers: [],
            annotations: [],
            getHoverMarkers: () => [],
            htmlLabels: args.series.flatMap((s) =>
                s.data.map((sample) => ({
                    x: sample.at,
                    y: sample.amount,
                    content: sample.caption,
                    size: {width: 40, height: 16},
                })),
            ),
        },
    }));
    registerSeriesPlugin(sampleShapesPlugin);
    const onReady = jest.fn();
    const view = renderChart(<Chart onReady={onReady} data={data} />);
    await screen.findByText(first.caption);
    await waitFor(() => expect(onReady).toHaveBeenCalled());
    view.unmount();
    expect(screen.queryByText(first.caption)).toBeNull();
});
