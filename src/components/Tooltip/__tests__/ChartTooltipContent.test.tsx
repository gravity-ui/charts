/* @jest-environment jsdom */
import React from 'react';

import {ThemeProvider} from '@gravity-ui/uikit';
import {act, render, renderHook, screen} from '@testing-library/react';
import {dispatch} from 'd3-dispatch';

import type {PreparedYAxis} from '~core/axes/types';
import {builtInSeriesRegistry} from '~core/series/seriesRegistry';
import * as seriesRegistry from '~core/series/seriesRegistry';
import {prepareTooltipHeaderFormat} from '~core/tooltip/header';

import type {PreparedTooltip} from '../../../hooks/types';
import {useTooltip} from '../../../hooks/useTooltip';
import type {
    ChartTooltipRendererArgs,
    ChartTooltipRowRendererArgs,
    ChartYAxis,
    TooltipDataChunk,
    TooltipDataChunkLine,
    WaterfallSeries,
    XRangeSeries,
} from '../../../types';
import {ChartTooltipContent, TooltipContent} from '../ChartTooltipContent';

function makeChunk(name: string, y: number, yAxis: number): TooltipDataChunkLine {
    const series = {type: 'line' as const, id: name, name, yAxis};
    return {data: {x: 0, y}, series};
}

afterEach(() => jest.restoreAllMocks());

it('preserves automatic header formatting and raw chunks when a custom renderer reuses default content', () => {
    const series: WaterfallSeries = {
        type: 'waterfall',
        name: 'Revenue',
        data: [{x: Date.UTC(2025, 0, 1), y: 150}],
    };
    const hovered: TooltipDataChunk[] = [{series, data: series.data[0], subTotal: 150}];
    const xAxis = {type: 'datetime' as const};
    const headerFormat = prepareTooltipHeaderFormat({
        registry: builtInSeriesRegistry,
        seriesData: [series],
        xAxis,
    })(hovered);
    const renderer = jest.fn((args: ChartTooltipRendererArgs) => <ChartTooltipContent {...args} />);
    render(
        <ThemeProvider theme="light">
            <TooltipContent
                hovered={hovered}
                xAxis={xAxis}
                headerFormat={headerFormat}
                renderer={renderer}
            />
        </ThemeProvider>,
    );
    expect(screen.getByText('01.01.25')).toBeTruthy();
    expect(renderer).toHaveBeenCalledWith(
        expect.objectContaining({
            hovered,
            headerFormat: {type: 'date', format: 'DD.MM.YY'},
        }),
    );
    expect(renderer.mock.calls[0][0].hovered[0].data).toBe(series.data[0]);
});

it.each([true, false])(
    'preserves all Y axes when a custom renderer reuses default content (legacy axis: %s)',
    (includeLegacyAxis) => {
        const hovered = [makeChunk('Primary', 10, 0), makeChunk('Secondary', 1, 1)];
        const yAxes: ChartYAxis[] = [
            {type: 'linear'},
            {type: 'category', categories: ['First', 'Second']},
        ];
        const formatter = jest.fn(({value}) => String(value));
        render(
            <ThemeProvider theme="light">
                <TooltipContent
                    hovered={hovered}
                    yAxis={includeLegacyAxis ? yAxes[0] : undefined}
                    yAxes={yAxes}
                    renderer={(args) => (
                        <ChartTooltipContent
                            {...args}
                            totals={{enabled: true, valueFormat: {type: 'custom', formatter}}}
                        />
                    )}
                />
            </ThemeProvider>,
        );
        expect(formatter).toHaveBeenCalledWith({value: 10});
    },
);

it.each(['bar-y', 'x-range'] as const)(
    'preserves the supplied Y axes when a custom renderer reuses the %s header',
    (type) => {
        const hovered: TooltipDataChunk[] = [
            type === 'bar-y'
                ? {data: {x: 10, y: 1}, series: {type, name: 'Series', data: []}}
                : {
                      data: {x0: 10, x1: 20, y: 1},
                      series: {type, name: 'Series', data: []},
                  },
        ];
        const yAxes: ChartYAxis[] = [
            {type: 'category', categories: ['First', 'Header']},
            {type: 'category', categories: ['First', 'Secondary']},
        ];
        const formatter = jest.fn(({value}) => String(value));
        render(
            <ThemeProvider theme="light">
                <TooltipContent
                    hovered={hovered}
                    yAxes={yAxes}
                    headerFormat={{type: 'custom', formatter}}
                    renderer={(args) => <ChartTooltipContent {...args} />}
                />
            </ThemeProvider>,
        );
        expect(formatter).toHaveBeenCalledWith({value: 'Header'});
        expect(screen.getByText('Header')).toBeTruthy();
    },
);

it('uses an explicit empty Y axes array instead of falling back to the legacy axis', () => {
    const hovered = [makeChunk('Primary', 10, 0), makeChunk('Secondary', 1, 1)];
    const formatter = jest.fn(({value}) => String(value));
    render(
        <ThemeProvider theme="light">
            <ChartTooltipContent
                hovered={hovered}
                yAxis={{type: 'category', categories: ['First', 'Second']}}
                yAxes={[]}
                totals={{enabled: true, valueFormat: {type: 'custom', formatter}}}
            />
        </ThemeProvider>,
    );
    expect(formatter).toHaveBeenCalledWith({value: 11});
});

it('uses each series axis for built-in totals while preserving custom callback arguments', () => {
    const hovered = [makeChunk('Primary', 10, 0), makeChunk('Secondary', 1, 1)];
    const yAxes: ChartYAxis[] = [
        {type: 'linear'},
        {type: 'category', categories: ['First', 'Second']},
    ];
    const formatter = jest.fn(({value}) => String(value));
    const renderer = jest.fn(() => null);
    render(
        <ThemeProvider theme="light">
            <TooltipContent
                yAxes={yAxes}
                hovered={hovered}
                yAxis={yAxes[0]}
                renderer={renderer}
                totals={{enabled: true, valueFormat: {type: 'custom', formatter}}}
            />
        </ThemeProvider>,
    );
    expect(formatter).toHaveBeenCalledWith({value: 10});
    expect(renderer).toHaveBeenCalledWith(
        expect.objectContaining({hovered, yAxis: yAxes[0], yAxes}),
    );
});

it('honors an explicit public yAxis inside a custom renderer, just as outside the chart', () => {
    const hovered = [makeChunk('Secondary', 0, 1), makeChunk('Primary', 1, 0)];
    const yAxes: ChartYAxis[] = [
        {type: 'category', categories: ['First', 'Second']},
        {type: 'linear'},
    ];
    const customAxis: ChartYAxis = {type: 'linear'};
    const totalsFormatter = jest.fn(({value}) => String(value));
    const totals = {
        enabled: true,
        valueFormat: {type: 'custom' as const, formatter: totalsFormatter},
    };
    const {rerender} = render(
        <ThemeProvider theme="light">
            <TooltipContent
                hovered={hovered}
                yAxis={yAxes[0]}
                yAxes={yAxes}
                hoveredValues={['Ignored', 'Ignored']}
                renderer={(args) => (
                    <ChartTooltipContent
                        {...args}
                        yAxis={customAxis}
                        yAxes={undefined}
                        totals={totals}
                    />
                )}
            />
        </ThemeProvider>,
    );
    expect(totalsFormatter).toHaveBeenCalledWith({value: 1});
    totalsFormatter.mockClear();
    rerender(
        <ThemeProvider theme="light">
            <ChartTooltipContent hovered={hovered} yAxis={customAxis} totals={totals} />
        </ThemeProvider>,
    );
    expect(totalsFormatter).toHaveBeenCalledWith({value: 1});
});

it('provides all Y axes to custom totals and row renderers', () => {
    const hovered = [makeChunk('Primary', 10, 0), makeChunk('Secondary', 1, 1)];
    const yAxes: ChartYAxis[] = [
        {type: 'linear'},
        {type: 'category', categories: ['First', 'Second']},
    ];
    const aggregation = jest.fn(({hovered: chunks, yAxes: axes}) =>
        chunks.reduce((sum: number, item: TooltipDataChunkLine) => {
            const axis = axes[item.series.yAxis ?? 0] ?? axes[0];
            return (
                sum +
                (axis.type !== 'category' && typeof item.data.y === 'number' ? item.data.y : 0)
            );
        }, 0),
    );
    const formatter = jest.fn(({value}) => String(value));
    const rowRenderer = jest.fn(({id}) => <tr key={id} />);
    render(
        <ThemeProvider theme="light">
            <TooltipContent
                hovered={hovered}
                yAxis={yAxes[0]}
                yAxes={yAxes}
                rowRenderer={rowRenderer}
                totals={{enabled: true, aggregation, valueFormat: {type: 'custom', formatter}}}
            />
        </ThemeProvider>,
    );
    expect(aggregation).toHaveBeenCalledWith({hovered, xAxis: undefined, yAxis: yAxes[0], yAxes});
    expect(formatter).toHaveBeenCalledWith({value: 10});
    expect(rowRenderer).toHaveBeenCalledTimes(2);
    expect(rowRenderer).toHaveBeenCalledWith(expect.objectContaining({hovered, yAxes}));
});

it('reuses prepared values for totals after sorting instead of resolving plugin values again', () => {
    const original = seriesRegistry.getSeriesPlugin;
    const getValue = jest.fn(({item}) => item.data.y);
    jest.spyOn(seriesRegistry, 'getSeriesPlugin').mockImplementation((type, registry) => {
        const plugin = original(type, registry);
        return {...plugin, tooltip: plugin.tooltip ? {...plugin.tooltip, getValue} : undefined};
    });
    const dispatcher = dispatch('hover-shape');
    const tooltip = {enabled: true, sorting: {key: 'value'}} as PreparedTooltip;
    const yAxis = [{type: 'linear'}] as PreparedYAxis[];
    const hovered = [makeChunk('Ten', 10, 0), makeChunk('One', 1, 0)];
    const formatter = jest.fn(({value}) => String(value));
    const {result} = renderHook(() =>
        useTooltip({dispatcher, tooltip, yAxis, seriesData: undefined}),
    );
    act(() => dispatcher.call('hover-shape', undefined, hovered, [10, 20]));
    render(
        <ThemeProvider theme="light">
            <TooltipContent
                hovered={result.current.hovered}
                hoveredValues={result.current.hoveredValues}
                yAxes={yAxis}
                totals={{enabled: true, valueFormat: {type: 'custom', formatter}}}
            />
        </ThemeProvider>,
    );
    expect(getValue).toHaveBeenCalledTimes(2);
    expect(formatter).toHaveBeenCalledWith({value: 11});
    expect(hovered.map((item) => item.data.y)).toEqual([10, 1]);
});

it.each([
    {name: 'in the given chart language', formats: {number: {lang: 'en'}}, value: '1,234.5'},
    {name: 'as before without chart formats', formats: undefined, value: '1 234,5'},
])('formats numbers $name', ({formats, value}) => {
    render(
        <ThemeProvider theme="light">
            <ChartTooltipContent
                hovered={[makeChunk('Primary', 1234.5, 0)]}
                yAxis={{type: 'linear'}}
                valueFormat={{type: 'number'}}
                formats={formats}
            />
        </ThemeProvider>,
    );
    expect(screen.getByText(value)).toBeTruthy();
});

it('formats both ends of unprepared x-range and area-range chunks in the given chart language', () => {
    const tooltip = {valueFormat: {type: 'number' as const}};
    const hovered: TooltipDataChunk[] = [
        {
            data: {x0: 1234.5, x1: 2345.5, y: 0},
            series: {type: 'x-range', name: 'Interval', data: [], tooltip},
        },
        {
            data: {x: 0, y0: 1234.5, y1: 2345.5},
            series: {type: 'area-range', id: 'range', name: 'Range', tooltip},
        },
    ];
    render(
        <ThemeProvider theme="light">
            <ChartTooltipContent hovered={hovered} formats={{number: {lang: 'en'}}} />
        </ThemeProvider>,
    );
    expect(screen.getAllByText('1,234.5 — 2,345.5')).toHaveLength(2);
});

it('gives row renderers the value of an unprepared x-range chunk in the given chart language', () => {
    const series: XRangeSeries = {
        type: 'x-range',
        name: 'Interval',
        data: [],
        tooltip: {valueFormat: {type: 'number'}},
    };
    const rowRenderer = jest.fn(({id}: ChartTooltipRowRendererArgs) => <tr key={id} />);
    render(
        <ThemeProvider theme="light">
            <ChartTooltipContent
                hovered={[{data: {x0: 1234.5, x1: 2345.5, y: 0}, series}]}
                formats={{number: {lang: 'en'}}}
                rowRenderer={rowRenderer}
            />
        </ThemeProvider>,
    );
    expect(rowRenderer).toHaveBeenCalledWith(
        expect.objectContaining({value: '1,234.5 — 2,345.5', formattedValue: '1,234.5 — 2,345.5'}),
    );
    expect(series.tooltip).toEqual({valueFormat: {type: 'number'}});
});

it('keeps the chunks when their series formats need no chart language', () => {
    const hovered: TooltipDataChunk[] = [
        makeChunk('Primary', 1, 0),
        {
            data: {x0: 1, x1: 2, y: 0},
            series: {
                type: 'x-range',
                name: 'Interval',
                data: [],
                tooltip: {valueFormat: {type: 'number', lang: 'en'}},
            },
        },
    ];
    const renderer = jest.fn((_args: ChartTooltipRendererArgs) => null);
    render(
        <ThemeProvider theme="light">
            <ChartTooltipContent
                hovered={hovered}
                formats={{number: {lang: 'en'}}}
                renderer={renderer}
            />
        </ThemeProvider>,
    );
    expect(renderer.mock.calls[0][0].hovered).toBe(hovered);
});
