/** @jest-environment jsdom */ // eslint-disable-line jsdoc/check-tag-names

import {scaleOrdinal} from 'd3-scale';

import {
    defineSeriesPlugin,
    registerSeriesPlugin,
    builtInSeriesRegistry as registry,
} from '~core/series/seriesRegistry';

import {getShapes} from '../../../hooks/useShapes';
import type {ChartSeries, ChartSeriesOptions} from '../../../types';
import {prepareTooltipHeaderFormat} from '../../tooltip/header';
import {getClosestPoints} from '../../utils/get-closest-data';
import {getPreparedOptions} from '../prepare-options';
import {getPreparedSeries} from '../prepareSeries';
import type {PreparedLegendOptions, PreparedSeries} from '../types';

import {samplePlugin} from './fixtures/custom-plugin';
import type {SampleSeries} from './fixtures/custom-plugin';

const legend = {enabled: false} as PreparedLegendOptions;
const bounds = {boundsWidth: 100, boundsHeight: 100};
const createColorScale = () => scaleOrdinal<string, string>().range(['black']);

beforeAll(() => registerSeriesPlugin(samplePlugin));
afterEach(() => jest.restoreAllMocks());

test('raw preparation receives the user options and geometry receives the merged options', async () => {
    const point = {at: 10, amount: 20, caption: 'Orders'};
    const options = Object.freeze({'test-sample': Object.freeze({offset: 8})});
    const prepareSeries = jest.spyOn(samplePlugin.series, 'prepare');
    const prepareShapeData = jest.spyOn(samplePlugin.layers, 'prepareData');
    const series = await getPreparedSeries({
        registry,
        seriesData: [{type: 'test-sample', data: [point]}] as unknown as ChartSeries[],
        seriesOptions: options as unknown as ChartSeriesOptions,
        colors: ['black'],
        preparedLegend: legend,
    });
    await getShapes({
        registry,
        ...bounds,
        series,
        seriesOptions: getPreparedOptions(options as unknown as ChartSeriesOptions, registry),
        clipPathId: 'plot',
        htmlLayout: null,
        split: {plots: [], gap: 0},
        xAxis: null,
        yAxis: [],
    });
    expect(prepareSeries.mock.calls[0][0].seriesOptions).toBe(options);
    expect(prepareShapeData.mock.calls[0][0].seriesOptions).toMatchObject({
        'test-sample': {offset: 8},
    });
    expect(samplePlugin.series.optionsDefaults).toEqual({offset: 4});
});

test.each(['chunks', 'xLookupPoints'] as const)(
    '%s selection preserves custom fields and original points',
    async (strategy) => {
        const point = {at: 10, amount: 20, caption: 'Orders'};
        const [series] = await samplePlugin.series.prepare({
            series: [{type: 'test-sample', data: [point]}],
            colorScale: createColorScale(),
            colors: ['black'],
            legend,
        });
        const chunk = {series, data: point, caption: 'Value'};
        jest.spyOn(samplePlugin.tooltip, 'prepareData').mockReturnValue(
            strategy === 'chunks'
                ? {
                      chunks: [
                          {...chunk, closest: true},
                          {...chunk, caption: 'Details'},
                      ],
                  }
                : {xLookupPoints: [{...chunk, x: 10, y0: 20, y1: 20}]},
        );
        const chunks = getClosestPoints({
            registry,
            ...bounds,
            position: [10, 20],
            shapesBySeriesType: new Map([['test-sample', [{}]]]),
        });
        expect(chunks).toMatchObject(
            strategy === 'chunks'
                ? [{caption: 'Value', closest: true}, {caption: 'Details'}]
                : [{caption: 'Value', closest: true}],
        );
        expect(chunks.every((item) => item.data === point)).toBe(true);
    },
);

test('the header group policy receives the point representation of each series phase', () => {
    type PreparedSample = ReturnType<typeof samplePlugin.series.prepare>[number];
    type Reduced = Omit<PreparedSample, 'data'> & {data: {at: number}[]};
    const raw: SampleSeries = {
        type: 'test-sample',
        data: [{at: 10, amount: 20, caption: 'Orders'}],
    };
    const plugin = defineSeriesPlugin<{
        raw: SampleSeries;
        prepared: Reduced;
        shape: object;
    }>()({
        type: 'test-sample',
        series: {
            prepare: ({series, colorScale, colors, legend: options}) =>
                samplePlugin.series
                    .prepare({series, colorScale, colors, legend: options})
                    .map((item) => ({...item, data: item.data.map(({at}) => ({at}))})),
        },
        layers: {prepareData: () => ({renderData: []}), render: () => undefined},
        tooltip: {
            prepareData: () => ({chunks: []}),
            rows: [],
            header: {
                axis: 'x',
                getValue: ({item}) => item.data.at,
                getPointGroupEnabled: ({data}) =>
                    'caption' in data ? data.caption === 'Orders' : data.at === 10,
            },
        },
    });
    const [prepared] = plugin.series.prepare({
        series: [raw],
        legend,
        colors: ['black'],
        colorScale: createColorScale(),
    });
    const policy = jest.spyOn(plugin.tooltip.header, 'getPointGroupEnabled');
    registerSeriesPlugin(plugin);
    try {
        prepareTooltipHeaderFormat({
            registry,
            seriesData: [raw, prepared] as unknown as (ChartSeries | PreparedSeries)[],
        });
        expect(policy.mock.calls).toEqual([
            [{series: raw, data: raw.data[0]}],
            [{series: prepared, data: {at: 10}}],
        ]);
    } finally {
        registerSeriesPlugin(samplePlugin);
    }
});
