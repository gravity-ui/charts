/** @jest-environment jsdom */ // eslint-disable-line jsdoc/check-tag-names
import React from 'react';

import {fireEvent, screen, waitFor} from '@testing-library/react';

import {Chart, ChartTooltipContent} from '@gravity-ui/charts';
import type {ChartDataWithPlugins} from '@gravity-ui/charts';
import {defineSeriesPlugin, prepareLegendSymbol} from '@gravity-ui/charts/core';
import type {BasePreparedSeries} from '@gravity-ui/charts/core';

import {renderChart} from '../../../components/__tests__/utils';

interface Raw {
    type: 'custom';
    data: {x: number; y: number}[];
}
interface Prepared extends Raw, BasePreparedSeries {
    size: number;
}
interface Types {
    raw: Raw;
    prepared: Prepared;
    options: {custom: {size: number}};
    shape: {series: Prepared};
}

function makePlugin(size: number, axes = true) {
    const validate = jest.fn();
    const draw = jest.fn();
    const plugin = defineSeriesPlugin<Types>({
        type: 'custom',
        axes,
        series: {
            optionsDefaults: {size},
            validate,
            prepare: ({series}) =>
                series.map((item) => ({
                    ...item,
                    size,
                    id: 'one',
                    name: 'Test',
                    color: 'red',
                    visible: true,
                    custom: undefined,
                    cursor: null,
                    tooltip: undefined,
                    legend: {
                        enabled: false,
                        groupId: 'one',
                        itemText: 'Test',
                        symbol: prepareLegendSymbol({}),
                    },
                })),
        },
        layers: {
            getKey: () => 'custom layer',
            prepareData: ({series, seriesOptions, isRangeSlider}) => {
                draw(
                    series[0].data,
                    series[0].size,
                    seriesOptions.custom?.size,
                    Boolean(isRangeSlider),
                );
                return {
                    renderData: series.map((item) => ({
                        series: item,
                        htmlLabels: [],
                        annotations: [],
                        markers: [],
                        getHoverMarkers: () => [],
                    })),
                };
            },
            render: ({plot, seriesOptions}) => {
                const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
                circle.setAttribute('r', String(seriesOptions.custom?.size));
                circle.setAttribute('role', 'img');
                circle.setAttribute('aria-label', 'Sample ' + size);
                plot.append(circle);
                return () => circle.remove();
            },
        },
        tooltip: {
            prepareData: ({data}) => ({
                chunks: [{series: data[0].series, data: data[0].series.data[0], closest: true}],
            }),
            rows: [{id: 'size', cells: [{id: 'name', source: () => `Size ${size}`}]}],
        },
    });
    return {plugin, validate, draw};
}

const raw: Raw = Object.freeze({
    type: 'custom',
    data: [
        {x: 42, y: 2},
        {x: 70, y: 4},
    ],
});
type Data = ChartDataWithPlugins<readonly [ReturnType<typeof makePlugin>['plugin']]>;

beforeEach(() => {
    jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
        measureText: (text: string) => ({
            width: text.length * 6,
            fontBoundingBoxAscent: 10,
            fontBoundingBoxDescent: 2,
            actualBoundingBoxLeft: 0,
            actualBoundingBoxRight: text.length * 6,
        }),
    } as CanvasRenderingContext2D);
});
afterEach(() => jest.restoreAllMocks());

it('isolates two charts with shared input and inherits the registry in tooltip renderers', async () => {
    const first = makePlugin(3, false);
    const second = makePlugin(5, false);
    const data: Data = {
        series: {data: [raw]},
        tooltip: {renderer: (args) => <ChartTooltipContent {...args} />},
    };
    for (const {plugin} of [first, second]) {
        const onReady = jest.fn();
        renderChart(<Chart data={data} plugins={[plugin]} onReady={onReady} />);
        await waitFor(() => expect(onReady).toHaveBeenCalled());
    }
    for (const size of [3, 5]) {
        const circle = screen.getByRole('img', {name: 'Sample ' + size});
        expect(circle.getAttribute('r')).toBe(String(size));
        fireEvent(circle, new MouseEvent('pointermove', {bubbles: true, clientX: 42, clientY: 2}));
    }
    expect(await screen.findByText('Size 3')).toBeTruthy();
    expect(await screen.findByText('Size 5')).toBeTruthy();
});

it.each([
    {type: 'category' as const, categories: ['A', 'B']},
    {type: 'linear' as const, rangeSlider: {enabled: true, defaultRange: {size: 0.5}}},
])('keeps pixel coordinates in an axis-free layer with a $type X axis', async (xAxis) => {
    const {plugin, draw} = makePlugin(3, false);
    const data: Data = {
        legend: {enabled: false},
        xAxis,
        series: {
            data: [
                raw,
                {
                    type: 'line',
                    name: 'Line',
                    data: [
                        {x: 0, y: 1},
                        {x: 1, y: 3},
                    ],
                },
            ],
        },
    };
    renderChart(<Chart data={data} plugins={[plugin]} />);
    await waitFor(() => expect(draw).toHaveBeenCalledWith(raw.data, 3, 3, false));
});

it('updates the chart and slider together when the descriptor changes', async () => {
    const first = makePlugin(3);
    const second = makePlugin(5);
    const data: Data = {xAxis: {rangeSlider: {enabled: true}}, series: {data: [raw]}};
    const view = renderChart(<Chart data={data} plugins={[first.plugin]} />);
    await waitFor(() => expect(first.draw).toHaveBeenCalledWith(raw.data, 3, 3, true));
    first.draw.mockClear();
    view.rerender(<Chart data={data} plugins={[second.plugin]} />);
    await waitFor(() => expect(second.draw).toHaveBeenCalledWith(raw.data, 5, 5, true));
    expect(second.validate).toHaveBeenCalled();
    expect(first.draw).not.toHaveBeenCalled();
    expect(second.draw).not.toHaveBeenCalledWith(raw.data, 3, 5, true);
    expect(second.draw).toHaveBeenCalledWith(raw.data, 5, 5, false);
});
