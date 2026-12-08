/** @jest-environment jsdom */ // eslint-disable-line jsdoc/check-tag-names

import {scaleOrdinal} from 'd3-scale';

import {getShapes} from '../../../hooks/useShapes';
import type {ChartSeries, ChartSeriesOptions} from '../../../types';
import {getClosestPoints} from '../../utils/get-closest-data';
import type * as Options from '../prepare-options';
import {getPreparedOptions} from '../prepare-options';
import {getPreparedSeries} from '../prepareSeries';
import type * as Registry from '../seriesRegistry';
import {registerSeriesPlugin} from '../seriesRegistry';
import type {PreparedLegendOptions} from '../types';

import {samplePlugin} from './fixtures/custom-plugin';

const legend = {enabled: false} as PreparedLegendOptions;
const bounds = {boundsWidth: 100, boundsHeight: 100};
const colorScale = () => scaleOrdinal<string, string>().range(['black']);

beforeAll(() => registerSeriesPlugin(samplePlugin));
afterEach(() => jest.restoreAllMocks());

test.each([undefined, 8])(
    'preparation retains raw options and geometry receives merged defaults: %s',
    async (offset) => {
        const point = {at: 10, amount: 20, caption: 'Orders'};
        const options =
            offset === undefined ? undefined : Object.freeze({sample: Object.freeze({offset})});
        const prepareSeries = jest.spyOn(samplePlugin.series, 'prepare');
        const prepareShapeData = jest.spyOn(samplePlugin.layers, 'prepareData');
        const series = await getPreparedSeries({
            seriesData: [{type: 'sample', data: [point]}] as unknown as ChartSeries[],
            seriesOptions: options as unknown as ChartSeriesOptions,
            colors: ['black'],
            preparedLegend: legend,
        });
        await getShapes({
            ...bounds,
            series,
            seriesOptions: getPreparedOptions(options as unknown as ChartSeriesOptions),
            clipPathId: 'plot',
            htmlLayout: null,
            split: {plots: [], gap: 0},
            xAxis: null,
            yAxis: [],
        });
        expect(prepareSeries.mock.calls[0][0].seriesOptions).toBe(options);
        expect(prepareShapeData.mock.calls[0][0].seriesOptions).toEqual(
            expect.objectContaining({sample: {offset: offset ?? 4}}),
        );
        expect(samplePlugin.series.optionsDefaults).toEqual({offset: 4});
    },
);

test.each(['chunks', 'xLookupPoints'] as const)(
    '%s selection preserves custom fields and original points',
    async (strategy) => {
        const point = {at: 10, amount: 20, caption: 'Orders'};
        const [series] = await samplePlugin.series.prepare({
            series: [{type: 'sample', data: [point]}],
            colorScale: colorScale(),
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
            ...bounds,
            position: [10, 20],
            shapesBySeriesType: new Map([['sample', [{}]]]),
        });
        expect(chunks).toMatchObject(
            strategy === 'chunks'
                ? [{caption: 'Value', closest: true}, {caption: 'Details'}]
                : [{caption: 'Value', closest: true}],
        );
        expect(chunks.every((item) => item.data === point)).toBe(true);
    },
);

test('an isolated registry resolves only registered defaults and never mutates them', () => {
    jest.isolateModules(() => {
        const registry = jest.requireActual<typeof Registry>('../seriesRegistry');
        const options = jest.requireActual<typeof Options>('../prepare-options');
        expect(registry.getRegisteredSeriesTypes()).toEqual([]);
        expect(options.getPreparedOptions()).toEqual({});
        expect(() => registry.getSeriesPlugin('sample')).toThrow('Unknown series type');
        registry.registerSeriesPlugin(samplePlugin);
        expect(registry.getRegisteredSeriesTypes()).toEqual(['sample']);
        expect(options.getPreparedOptions()).toEqual({sample: {offset: 4}});
        // Replace a declaration without importing or registering any built-in plugin.
        registry.registerSeriesPlugin({
            ...samplePlugin,
            series: {
                ...samplePlugin.series,
                optionsDefaults: {offset: 9},
            },
        });
        expect(options.getPreparedOptions()).toEqual({sample: {offset: 9}});
        expect(registry.hasSeriesPlugin('line')).toBe(false);
    });
});
