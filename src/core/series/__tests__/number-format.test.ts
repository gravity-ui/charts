import type {ChartSeries, LineSeries, ScatterSeries, WaterfallSeries} from '../../../types';
import {getPreparedSeries, resolveSeriesNumberFormats} from '../prepareSeries';
import type {PreparedLegendOptions} from '../types';

const EN = {lang: 'en'};

function getLine(series?: Partial<LineSeries>): LineSeries {
    return {type: 'line', name: 'Series', data: [{x: 0, y: 1}], ...series};
}

async function prepare(series: ChartSeries) {
    return getPreparedSeries({
        seriesData: [series],
        seriesOptions: undefined,
        colors: ['#000', '#f00', '#0f0'],
        preparedLegend: {enabled: false} as PreparedLegendOptions,
        chartNumberFormat: EN,
    });
}

describe('resolveSeriesNumberFormats', () => {
    test('fills the chart language into the series number formats', () => {
        const series = getLine({
            dataLabels: {enabled: true, format: {type: 'number', precision: 1}},
            tooltip: {enabled: true, valueFormat: {type: 'number'}},
        });

        expect(resolveSeriesNumberFormats(series, EN)).toEqual({
            ...series,
            dataLabels: {enabled: true, format: {type: 'number', precision: 1, lang: 'en'}},
            tooltip: {enabled: true, valueFormat: {type: 'number', lang: 'en'}},
        });
    });

    test('keeps the lang of a series format over the chart language', () => {
        const series = getLine({
            dataLabels: {format: {type: 'number', lang: 'ru'}},
            tooltip: {valueFormat: {type: 'number'}},
        });
        const resolved = resolveSeriesNumberFormats(series, EN);

        expect(resolved.dataLabels).toBe(series.dataLabels);
        expect(resolved.tooltip?.valueFormat).toEqual({type: 'number', lang: 'en'});
    });

    test.each([undefined, {}, {lang: undefined}])(
        'returns the same series when the chart has no language (%p)',
        (chartNumberFormat) => {
            const series = getLine({dataLabels: {format: {type: 'number'}}});

            expect(resolveSeriesNumberFormats(series, chartNumberFormat)).toBe(series);
        },
    );

    test.each<[string, LineSeries]>([
        ['no formats', getLine()],
        [
            'non-number formats',
            getLine({
                dataLabels: {format: {type: 'custom', formatter: ({value}) => String(value)}},
                tooltip: {valueFormat: {type: 'date', format: 'YYYY'}},
            }),
        ],
    ])('returns the same series with %s', (_, series) => {
        expect(resolveSeriesNumberFormats(series, EN)).toBe(series);
    });

    test('copies only the changed objects and does not mutate the series', () => {
        const series = getLine({
            dataLabels: {format: {type: 'number'}},
            tooltip: {valueFormat: {type: 'number', lang: 'ru'}},
            custom: {id: 1},
        });
        const config = JSON.stringify(series);
        const resolved = resolveSeriesNumberFormats(series, EN);

        expect(JSON.stringify(series)).toBe(config);
        expect(resolved).not.toBe(series);
        expect(resolved.dataLabels).not.toBe(series.dataLabels);
        expect(resolved.tooltip).toBe(series.tooltip);
        expect(resolved.data).toBe(series.data);
        expect(resolved.custom).toBe(series.custom);
    });
});

describe('getPreparedSeries number formats', () => {
    test('gives plugins the series formats resolved with the chart language', async () => {
        const series = getLine({
            dataLabels: {enabled: true, format: {type: 'number'}},
            tooltip: {valueFormat: {type: 'number'}},
        });
        const config = JSON.stringify(series);
        const [prepared] = await prepare(series);

        expect(prepared).toMatchObject({
            dataLabels: {format: {type: 'number', lang: 'en'}},
            tooltip: {valueFormat: {type: 'number', lang: 'en'}},
        });
        expect(JSON.stringify(series)).toBe(config);
    });

    test('resolves the scatter cluster label format in the plugin', async () => {
        const series: ScatterSeries = {
            type: 'scatter',
            name: 'Series',
            data: [{x: 0, y: 1}],
            cluster: {enabled: true, dataLabels: {format: {type: 'number'}}},
        };
        const [prepared] = await prepare(series);

        expect(prepared).toMatchObject({
            cluster: {dataLabels: {format: {type: 'number', lang: 'en'}}},
        });
        expect(series.cluster?.dataLabels?.format).toEqual({type: 'number'});
    });

    test('resolves an explicit waterfall subtotal label format in the plugin', async () => {
        const series: WaterfallSeries = {
            type: 'waterfall',
            name: 'Series',
            data: [
                {x: 'A', y: 1},
                {x: 'B', role: 'subtotal'},
            ],
            subtotal: {dataLabels: {format: {type: 'number', precision: 1}}},
        };
        const prepared = await prepare(series);

        expect(prepared.map((item) => item.dataLabels.format)).toEqual([
            undefined,
            undefined,
            undefined,
            {type: 'number', precision: 1, lang: 'en'},
        ]);
        expect(series.subtotal?.dataLabels?.format).toEqual({type: 'number', precision: 1});
    });
});
