/** @jest-environment jsdom */
import React from 'react';

import {ChartTooltipContent} from '@gravity-ui/charts';
import {CHART_ERROR_CODE} from '@gravity-ui/charts/core';
import {LangProvider, ThemeProvider} from '@gravity-ui/uikit';
import {addLanguageKeysets} from '@gravity-ui/uikit/i18n';
import {render, screen} from '@testing-library/react';
import {getAxisDomainValues} from '~core/series/axis-domain';
import {bindSeriesPlugins} from '~core/series/seriesRegistry';
import type {ChartData} from '~core/types';
import {validateData} from '~core/validation';

import {boxplotPlugin} from '@gravity-ui/charts-boxplot';
import type {
    BoxplotChartData,
    BoxplotSeries,
    BoxplotSeriesData,
    BoxplotSeriesOptions,
    PartialKeysets,
} from '@gravity-ui/charts-boxplot';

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

it('uses both whiskers and outliers for the Y domain without adding zero', () => {
    const outliers = [1, 8, 8];
    const series = bind({
        ...raw,
        data: [{x: 0, low: 2, q1: 3, median: 4, q3: 5, high: 6, outliers}],
    });
    expect(new Set(getAxisDomainValues([series], 'y'))).toEqual(new Set([1, 2, 6, 8]));
    expect(outliers).toEqual([1, 8, 8]);
});

it('accepts tied quartiles and an empty outlier list', () => {
    validate({...raw, data: [point, {...point, x: 'B', q1: 0, q3: 0, outliers: []}]});
});

it('rejects an empty boxplot series alongside a populated series', () => {
    expect(() => validate({...raw, data: []})).toThrow(
        expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
    );
});

it.each([
    {label: false},
    {label: Infinity},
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
            message: expect.stringContaining('data[0]'),
        }),
    );
});

it('rejects the same category specified by both index and name', () => {
    expect(() => validate({...raw, data: [point, {...point, x: 'A'}]})).toThrow(/data\[1\]\.x/);
});

it('rejects an unknown Y axis', () => {
    expect(() => validate({...raw, yAxis: 1})).toThrow(/yAxis/);
});

it('rejects a negative corner radius on a series', () => {
    expect(() => validate({...raw, borderRadius: -1})).toThrow(/borderRadius/);
});

it.each([
    {barMaxWidth: 0},
    {barPadding: 1.1},
    {groupPadding: -1},
    {borderWidth: NaN},
    {borderRadius: Infinity},
    {whiskers: {capWidth: '5px!'}},
    {outliers: {marker: {radius: 0}}},
])('rejects invalid boxplot options %j', (options) => {
    expect(() => validate(raw, options)).toThrow(
        expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
    );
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
    Object.freeze(chunk.series);
    render(
        <ThemeProvider>
            <LangProvider lang="ru">
                <ChartTooltipContent plugins={[boxplotPlugin]} xAxis={xAxis} hovered={[chunk]} />
            </LangProvider>
        </ThemeProvider>,
    );
    expect(screen.getByText('A')).toBeDefined();
    expect(screen.getByRole('row', {name: 'Макс. 4 ms'})).toBeDefined();
    expect(screen.getByRole('row', {name: 'Мин. -3 ms'})).toBeDefined();
    expect(screen.getByText('Медиана')).toBeDefined();
    expect(screen.getByText('0 ms')).toBeDefined();
    expect(screen.getByText('Выброс')).toBeDefined();
    expect(screen.getByText('9 ms')).toBeDefined();
});

it('uses external Boxplot translations and follows the provider fallback when switching languages', () => {
    addLanguageKeysets<PartialKeysets>('es', {
        ChartsBoxplot: {label_high: 'Superior', label_outlier: 'Atípico'},
    });
    const chunk = {
        series: {type: 'boxplot' as const, id: 'b', name: 'Latency'},
        data: point,
        outlierIndex: 1,
    };
    const content = (lang: string) => (
        <ThemeProvider>
            <LangProvider lang={lang} fallbackLang="ru">
                <ChartTooltipContent plugins={[boxplotPlugin]} xAxis={xAxis} hovered={[chunk]} />
            </LangProvider>
        </ThemeProvider>
    );
    const {rerender} = render(content('en'));
    expect(screen.getByRole('row', {name: 'Max 4'})).toBeDefined();
    expect(screen.getByRole('row', {name: 'Min -3'})).toBeDefined();
    rerender(content('es'));
    expect(screen.getByRole('row', {name: 'Superior 4'})).toBeDefined();
    expect(screen.getByRole('row', {name: 'Atípico 9'})).toBeDefined();
    expect(screen.getByRole('row', {name: 'Медиана 0'})).toBeDefined();
});

it('excludes boxplot medians from mixed-series tooltip totals', () => {
    const totalFormatter = jest.fn(({value}) => String(value));
    const hovered = [
        {series: {type: 'boxplot' as const, id: 'a', name: 'Latency'}, data: {...point, median: 1}},
        {series: {type: 'line' as const, id: 'b', name: 'Target'}, data: {x: 0, y: 7}},
    ];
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
    expect(totalFormatter).toHaveBeenCalledWith({value: 7});
});
