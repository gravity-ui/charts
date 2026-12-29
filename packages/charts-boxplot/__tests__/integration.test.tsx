/** @jest-environment jsdom */
import React from 'react';

import {Chart, ChartTooltipContent, getDefaultTooltipHeaderFormat} from '@gravity-ui/charts';
import {CHART_ERROR_CODE, prepareLegendSymbol} from '@gravity-ui/charts/core';
import {LangProvider, ThemeProvider} from '@gravity-ui/uikit';
import {addLanguageKeysets} from '@gravity-ui/uikit/i18n';
import {render, screen, waitFor} from '@testing-library/react';
import {dispatch} from 'd3-dispatch';
import {scaleBand, scaleLinear} from 'd3-scale';
import {select} from 'd3-selection';
import {getAxisDomainValues} from '~core/series/axis-domain';
import {bindSeries, createSeriesRegistry} from '~core/series/seriesRegistry';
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

import {renderChart} from '../../../src/components/__tests__/utils';
import {prepareData} from '../src/layout';
import {render as drawBoxes} from '../src/renderer';
import type {PreparedSeries} from '../src/types';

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
const registry = createSeriesRegistry([boxplotPlugin]);

function validate(series: BoxplotSeries, options?: BoxplotSeriesOptions) {
    const data: BoxplotChartData = {
        xAxis,
        series: {data: [series, {...raw, name: 'Control'}], options: {boxplot: options}},
    };
    validateData(data as ChartData, registry);
}

it('uses both whiskers and outliers for the Y domain without adding zero', () => {
    const outliers = [1, 8, 8];
    const series = bindSeries(
        {
            ...raw,
            data: [{x: 0, low: 2, q1: 3, median: 4, q3: 5, high: 6, outliers}],
        },
        registry,
    );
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

it('accepts a mixed chart when calculating the default tooltip header', () => {
    const seriesData: BoxplotChartData['series']['data'] = [
        raw,
        {type: 'line', name: 'Target', data: [{x: 0, y: 1}]},
    ];
    expect(getDefaultTooltipHeaderFormat({seriesData, xAxis, plugins: [boxplotPlugin]})).toEqual(
        getDefaultTooltipHeaderFormat({
            seriesData: [seriesData[1]],
            xAxis,
            plugins: [boxplotPlugin],
        }),
    );
});

it.each([
    {visible: 'yes'},
    {legend: {enabled: 'false'}},
    {legend: {groupId: 35}},
    {legend: {itemText: []}},
    {legend: {itemStyle: {fontWeight: false}}},
    {dataLabels: {style: {fontSize: 42}}},
    {dataLabels: {style: {fontColor: false}}},
    {cursor: 5},
    {tooltip: {enabled: 1}},
    {tooltip: {valueFormat: {type: 'unknown'}}},
    {dataLabels: {style: 'bold'}},
])('rejects invalid series fields %j', (bad) => {
    expect(() => validate({...raw, ...bad} as BoxplotSeries)).toThrow(
        expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
    );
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

it('only highlights the selected series when two boxes share their source point', async () => {
    const bounds = {boundsWidth: 200, boundsHeight: 100, seriesOptions: {}};
    const series = ['first', 'second'].map<PreparedSeries>((id) => ({
        ...raw,
        id,
        type: 'boxplot',
        categories: xAxis.categories,
        yAxis: 0,
        visible: true,
        custom: undefined,
        cursor: null,
        tooltip: undefined,
        color: '#444444',
        borderRadius: 0,
        dataLabels: {},
        legend: {enabled: false, groupId: id, itemText: id, symbol: prepareLegendSymbol({})},
    }));
    const {renderData} = await prepareData({
        ...bounds,
        series,
        xScale: scaleBand<string>().domain(xAxis.categories).range([0, 200]),
        yScale: [scaleLinear().domain([-5, 10]).range([100, 0])],
    });
    const plot = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    const labelsPlot = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    const dispatcher = dispatch('hover-shape');
    const dispose = drawBoxes({...bounds, renderData, plot, labelsPlot, dispatcher});
    dispatcher.call('hover-shape', {}, [{series: series[0], data: point, closest: true}]);
    const [first, second] = select(plot)
        .selectAll<SVGGElement, unknown>('.gcharts-boxplot__point')
        .nodes();
    expect(first.getAttribute('color')).not.toBe(series[0].color);
    expect(second.getAttribute('color')).toBe(series[1].color);
    dispose?.();
});

it('can remove a plugin when replacing its series with a built-in series', async () => {
    const axes = {
        legend: {enabled: false},
        xAxis: {...xAxis, labels: {enabled: false}},
        yAxis: [{labels: {enabled: false}}],
    };
    const onReady = jest.fn();
    const view = renderChart(
        <Chart
            data={{...axes, series: {data: [raw]}}}
            plugins={[boxplotPlugin]}
            onReady={onReady}
        />,
    );
    await waitFor(() => expect(onReady).toHaveBeenCalled());
    onReady.mockClear();
    view.rerender(
        <Chart
            data={{...axes, series: {data: [{type: 'line', name: 'Target', data: [{x: 0, y: 1}]}]}}}
            onReady={onReady}
        />,
    );
    await waitFor(() => expect(onReady).toHaveBeenCalled());
});
