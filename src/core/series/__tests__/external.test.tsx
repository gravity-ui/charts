/** @jest-environment jsdom */
import React from 'react';

import {LangProvider, ThemeProvider} from '@gravity-ui/uikit';
import {render, screen} from '@testing-library/react';

import {Chart, ChartTooltipContent} from '@gravity-ui/charts';
import type {ChartDataWithPlugins} from '@gravity-ui/charts';
import {CHART_ERROR_CODE, defineSeriesPlugin} from '@gravity-ui/charts/plugin';
import type {BasePreparedSeries} from '@gravity-ui/charts/plugin';
import {boxplotPlugin} from '@gravity-ui/charts-boxplot';
import type {
    BoxplotChartData,
    BoxplotSeries,
    BoxplotSeriesData,
    BoxplotSeriesOptions,
} from '@gravity-ui/charts-boxplot';

import type {ChartData} from '../../types';
import {validateData} from '../../validation';
import {getAxisDomainValues} from '../axis-domain';
import {getPreparedOptions} from '../prepare-options';
import {bindSeriesPlugins, findSeriesPlugin} from '../seriesRegistry';

function samplePlugin<T extends string>(type: T) {
    interface Raw {
        type: T;
        data: {value: number}[];
    }
    return defineSeriesPlugin<{
        raw: Raw;
        prepared: BasePreparedSeries & Raw;
        shape: object;
        options: Record<T, {size?: number}>;
    }>({
        type,
        series: {prepare: () => []},
        layers: {prepareData: () => ({renderData: []}), render: () => {}},
    });
}

const xAxis = {type: 'category' as const, categories: ['A', 'B']};
const point: BoxplotSeriesData = {
    x: 0,
    low: -3,
    q1: -2,
    median: 0,
    q3: 1,
    high: 4,
    outliers: [-4, 9, 9],
};
const raw: BoxplotSeries = {type: 'boxplot', name: 'Latency', data: [point]};
const bind = bindSeriesPlugins([boxplotPlugin]);

function validate(series: BoxplotSeries, options?: BoxplotSeriesOptions) {
    const data: BoxplotChartData = {
        xAxis,
        series: {data: [series, {...raw, name: 'Control'}].map(bind), options: {boxplot: options}},
    };
    validateData(data as ChartData);
}

it('keeps bindings scoped to the owning chart and leaves input and built-ins unchanged', () => {
    const alternative = samplePlugin('boxplot');
    const other = bindSeriesPlugins([alternative]);
    const frozen = Object.freeze({...raw});
    const bound = bind(frozen);
    expect(findSeriesPlugin('boxplot', bound)).toBe(boxplotPlugin);
    expect(findSeriesPlugin('boxplot', other(frozen))).toBe(alternative);
    expect(findSeriesPlugin('boxplot', frozen)).toBeUndefined();
    expect(findSeriesPlugin('boxplot')).toBeUndefined();
    expect(bound.data[0]).toBe(point);
    expect(getPreparedOptions(undefined, [bound])).toMatchObject({boxplot: {barMaxWidth: 50}});
    expect(getPreparedOptions()).not.toHaveProperty('boxplot');
    expect(() => bindSeriesPlugins([boxplotPlugin, alternative])).toThrow(/duplicate/);
    expect(() => bindSeriesPlugins([samplePlugin('line')])).toThrow(/duplicate/);
    expect(() => validateData({xAxis, series: {data: [raw]}} as unknown as ChartData)).toThrow();
});

it('combines multiple external series and restricts options to the supplied descriptors', () => {
    const plugins = [boxplotPlugin, samplePlugin('sample')] as const;
    const data: ChartDataWithPlugins<typeof plugins> = {
        xAxis,
        series: {
            data: [
                raw,
                {type: 'sample', data: [{value: 1}]},
                {type: 'line', name: 'Target', data: []},
            ],
            options: {sample: {size: 4}, boxplot: {borderRadius: 3}},
        },
    };
    const [boundBox, boundSample] = data.series.data.map(bindSeriesPlugins(plugins));
    expect(findSeriesPlugin('boxplot', boundBox)).toBe(plugins[0]);
    expect(findSeriesPlugin('sample', boundSample)).toBe(plugins[1]);
    expect(findSeriesPlugin('sample')).toBeUndefined();
});

it('includes the supplied outliers and whiskers without adding zero or mutating input', () => {
    const single = bind({
        ...raw,
        data: [{...point, low: 3, q1: 3, median: 3, q3: 3, high: 3, outliers: [1, 6, 6]}],
    });
    validate(single);
    expect(getAxisDomainValues([single], 'y')).toEqual([3, 1, 6]);
    expect(single.data[0].outliers).toEqual([1, 6, 6]);
    validate({...raw, data: [point, {...point, x: 'B', outliers: []}]});
});

it('rejects an empty boxplot series alongside a populated series', () => {
    expect(() => validate({...raw, data: []})).toThrow(
        expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
    );
});

it.each([
    {median: Infinity},
    {low: NaN},
    {high: null},
    {q3: -1},
    {x: 'unknown'},
    {x: -1},
    {x: 0.5},
    {outliers: [-3]},
    {outliers: [4]},
    {outliers: [0]},
    {outliers: [NaN]},
    {outliers: null},
])('rejects invalid hidden boxes %j with a point path', (bad) => {
    expect(() =>
        validate({...raw, visible: false, data: [{...point, ...bad} as BoxplotSeriesData]}),
    ).toThrow(
        expect.objectContaining({
            code: CHART_ERROR_CODE.INVALID_DATA,
            message: expect.stringContaining('Latency".data[0]'),
        }),
    );
});

it('rejects equivalent category keys, invalid axes and invalid dimensions', () => {
    expect(() => validate({...raw, data: [point, {...point, x: 'A'}]})).toThrow(/data\[1\].x/);
    expect(() => validate({...raw, yAxis: 1})).toThrow(/yAxis/);
    expect(() => validate({...raw, borderRadius: -1})).toThrow(/borderRadius/);
    for (const options of [
        {barMaxWidth: 0},
        {barPadding: 1.1},
        {groupPadding: -1},
        {borderWidth: NaN},
        {borderRadius: Infinity},
        {whiskers: {capWidth: '5px!'}},
        {outliers: {marker: {radius: 0}}},
    ]) {
        expect(() => validate(raw, options)).toThrow(
            expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
        );
    }
});

it('renders public chunks with the chart language, category and per-series number format', () => {
    const chunk = {
        series: {
            type: 'boxplot' as const,
            id: 'b',
            name: 'Latency',
            tooltip: {
                valueFormat: {
                    type: 'custom' as const,
                    formatter: ({value}: {value: unknown}) => `${value} ms`,
                },
            },
        },
        data: point,
        outlierIndex: 1,
    };
    render(
        <ThemeProvider>
            <LangProvider lang="ru">
                <ChartTooltipContent plugins={[boxplotPlugin]} xAxis={xAxis} hovered={[chunk]} />
            </LangProvider>
        </ThemeProvider>,
    );
    expect(screen.getByText('A')).toBeDefined();
    expect(screen.getByText('Медиана')).toBeDefined();
    expect(screen.getByText('0 ms')).toBeDefined();
    expect(screen.getByText('Выброс')).toBeDefined();
    expect(screen.getByText('9 ms')).toBeDefined();
    expect(Object.getOwnPropertySymbols(chunk.series)).toHaveLength(0);
});

it('uses the built-in tooltip sum without adding boxplot medians', () => {
    const totalFormatter = jest.fn(({value}) => String(value));
    const hovered = ['Control', 'Treatment'].map((name) => ({
        series: {type: 'boxplot' as const, id: name, name},
        data: {...point, median: 1},
    }));
    render(
        <ThemeProvider>
            <ChartTooltipContent
                plugins={[boxplotPlugin]}
                xAxis={xAxis}
                hovered={hovered}
                totals={{enabled: true, valueFormat: {type: 'custom', formatter: totalFormatter}}}
            />
        </ThemeProvider>,
    );
    expect(totalFormatter).toHaveBeenCalledWith({value: 0});
});

// Compile-only checks for the component overload. Runtime validation is covered above.
export function checkChartProps(data: BoxplotChartData) {
    const plugins = [boxplotPlugin];
    const chart = <Chart data={data} plugins={plugins} />;
    // @ts-expect-error The standard chart contract stays closed.
    const plain = <Chart data={data} />;
    // @ts-expect-error A different descriptor cannot enable this series.
    const wrongPlugin = <Chart data={data} plugins={[samplePlugin('sample')]} />;
    // @ts-expect-error Markers are controlled by the supplied values.
    const invalid: BoxplotSeriesOptions = {outliers: {marker: {enabled: false}}};
    return {chart, plain, wrongPlugin, invalid};
}
