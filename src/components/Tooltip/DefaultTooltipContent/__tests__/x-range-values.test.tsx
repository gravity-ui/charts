/** @jest-environment jsdom */
import React from 'react';

import {ThemeProvider} from '@gravity-ui/uikit';
import {render, screen} from '@testing-library/react';

import {builtInSeriesRegistry as registry} from '~core/series/seriesRegistry';

import * as formatNumberModule from '../../../../libs/format-number';
import type {
    ChartTooltipRowRendererArgs,
    TooltipDataChunkXRange,
    XRangeSeriesData,
} from '../../../../types';
import {DefaultTooltipContent} from '../index';
import {getBuiltInAggregatedValue, getHoveredValues, getPreparedHovered} from '../utils';

function makeChunk(data: XRangeSeriesData, name = 'Interval'): TooltipDataChunkXRange {
    return {data, series: {type: 'x-range', name, data: []}};
}

afterEach(() => {
    jest.restoreAllMocks();
});

it.each([
    [{x0: 5, x1: 15, y: 100}, 10],
    [{x0: 15, x1: 5, y: 'Category'}, 10],
    [{x0: 5, x1: 5}, 0],
    [{x0: '5', x1: '15', y: 0}, 10],
    [{x0: Date.UTC(2025, 0, 1), x1: Date.UTC(2025, 0, 2), y: 0}, 86400000],
] as [XRangeSeriesData, number][])(
    'uses interval duration for %j without changing point fields',
    (data, expected) => {
        const original = {...data};
        expect(getHoveredValues({registry, hovered: [makeChunk(data)]})).toEqual([expected]);
        expect(data).toEqual(original);
    },
);

it.each([{categories: ['A', 'B', 'C']}, {categories: ['10', '20', '30']}])(
    'excludes category X intervals from numeric values: %j',
    ({categories}) => {
        const hovered = [
            makeChunk({x0: 0, x1: 2, y: 0}),
            makeChunk({x0: categories[0], x1: categories[2], y: 0}),
        ];
        const xAxis = {type: 'category' as const, categories};
        const values = getHoveredValues({registry, hovered, xAxis});
        expect(values).toEqual([undefined, undefined]);
        expect(getBuiltInAggregatedValue({aggregation: 'sum', values})).toBe(0);
        expect(
            getPreparedHovered({registry, hovered, xAxis, sorting: {key: 'value'}}).hovered,
        ).toEqual(hovered);
    },
);

it('sorts durations independently of Y positions and sums their widths', () => {
    const long = makeChunk({x0: 0, x1: 10, y: 0}, 'Long');
    const short = makeChunk({x0: 4, x1: 6, y: 2}, 'Short');
    const reverse = makeChunk({x0: 9, x1: 2, y: 1}, 'Reverse');
    const hovered = [long, short, reverse];
    const yAxes = [{type: 'category' as const, categories: ['A', 'Z', 'B']}];
    const ascending = getPreparedHovered({
        registry,
        hovered,
        yAxes,
        sorting: {key: 'value'},
    }).hovered;
    expect(ascending).toEqual([short, reverse, long]);
    expect(
        getPreparedHovered({registry, hovered, yAxes, sorting: {key: 'value', direction: 'desc'}})
            .hovered,
    ).toEqual([long, reverse, short]);
    const values = getHoveredValues({registry, hovered: ascending, yAxes});
    expect(values).toEqual([2, 7, 10]);
    expect(getBuiltInAggregatedValue({aggregation: 'sum', values})).toBe(19);
    expect(hovered).toEqual([long, short, reverse]);
});

it('keeps interval row values separate from the total duration', () => {
    const hovered = [makeChunk({x0: 0, x1: 10, y: 0}), makeChunk({x0: 4, x1: 6, y: 0})];
    const totalFormatter = jest.fn(({value}) => `total:${value}`);
    const rowRenderer = jest.fn(({id}: ChartTooltipRowRendererArgs) => <tr key={id} />);
    render(
        <ThemeProvider theme="light">
            <DefaultTooltipContent
                hovered={hovered}
                yAxis={{type: 'category', categories: ['Task']}}
                rowRenderer={rowRenderer}
                totals={{enabled: true, valueFormat: {type: 'custom', formatter: totalFormatter}}}
            />
        </ThemeProvider>,
    );
    expect(rowRenderer.mock.calls.map(([args]) => args.value)).toEqual(['0 — 10', '4 — 6']);
    expect(totalFormatter).toHaveBeenCalledWith({value: 12});
});

it('gives a chart-level custom value format the interval once', () => {
    const formatter = jest.fn(({value}) => `[${value}]`);
    render(
        <ThemeProvider theme="light">
            <DefaultTooltipContent
                hovered={[makeChunk({x0: 10, x1: 20, y: 0})]}
                valueFormat={{type: 'custom', formatter}}
            />
        </ThemeProvider>,
    );
    expect(formatter.mock.calls).toEqual([[{value: '10 — 20'}]]);
    expect(screen.getByText('[10 — 20]')).toBeTruthy();
});

it('gives a series custom value format each end and then the interval', () => {
    const formatter = jest.fn(({value}) => `[${value}]`);
    const chunk: TooltipDataChunkXRange = {
        data: {x0: 10, x1: 20, y: 0},
        series: {
            type: 'x-range',
            name: 'Interval',
            data: [],
            tooltip: {valueFormat: {type: 'custom', formatter}},
        },
    };
    render(
        <ThemeProvider theme="light">
            <DefaultTooltipContent hovered={[chunk]} />
        </ThemeProvider>,
    );
    expect(formatter.mock.calls.map(([args]) => args.value)).toEqual([10, 20, '[10] — [20]']);
    expect(screen.getByText('[[10] — [20]]')).toBeTruthy();
});

it.each([
    {name: 'its cells', rowRenderer: undefined},
    {
        name: 'a custom row renderer',
        rowRenderer: ({id, formattedValue}: ChartTooltipRowRendererArgs) => (
            <tr key={id}>
                <td>{formattedValue}</td>
            </tr>
        ),
    },
])('formats a number range once for $name', ({rowRenderer}) => {
    const formatNumber = jest.spyOn(formatNumberModule, 'formatNumber');
    const chunk: TooltipDataChunkXRange = {
        data: {x0: 1234.5, x1: 2345.5, y: 0},
        series: {
            type: 'x-range',
            name: 'Interval',
            data: [],
            tooltip: {valueFormat: {type: 'number'}},
        },
    };
    render(
        <ThemeProvider theme="light">
            <DefaultTooltipContent hovered={[chunk]} rowRenderer={rowRenderer} />
        </ThemeProvider>,
    );
    // One call for each end, made by the value cell `source`.
    expect(formatNumber).toHaveBeenCalledTimes(2);
    expect(screen.getByText('1 234,5 — 2 345,5')).toBeTruthy();
});

it('formats both ends with a chart-level value format the source did not use', () => {
    render(
        <ThemeProvider theme="light">
            <DefaultTooltipContent
                hovered={[makeChunk({x0: 1234.5, x1: 2345.5, y: 0})]}
                valueFormat={{type: 'number', precision: 2}}
            />
        </ThemeProvider>,
    );
    expect(screen.getByText('1 234,50 — 2 345,50')).toBeTruthy();
});
