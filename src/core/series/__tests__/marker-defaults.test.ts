import {scaleOrdinal} from 'd3-scale';

import {getSeriesPlugin, builtInSeriesRegistry as registry} from '~core/series/seriesRegistry';

import {DEFAULT_HALO_OPTIONS} from '../constants';
import {getPreparedSeries} from '../prepareSeries';
import type {PreparedLegendOptions} from '../types';

describe('marker halo defaults', () => {
    test.each(['line', 'area'] as const)(
        '%s overrides do not leak into another chart',
        async (type) => {
            const defaults = {...DEFAULT_HALO_OPTIONS};
            const args = {
                colorScale: scaleOrdinal<string, string>().range(['red']),
                colors: ['red'],
                legend: {enabled: false} as PreparedLegendOptions,
            };
            await getSeriesPlugin(type, registry).series.prepare({
                ...args,
                series: [{type, name: 'Customized', data: []}],
                seriesOptions: {
                    [type]: {states: {hover: {marker: {halo: {size: 20, opacity: 0.9}}}}},
                },
            });
            const [scatter] = await getSeriesPlugin('scatter', registry).series.prepare({
                ...args,
                series: [{type: 'scatter', name: 'Default', data: []}],
            });

            expect(DEFAULT_HALO_OPTIONS).toEqual(defaults);
            expect(scatter).toMatchObject({marker: {states: {hover: {halo: defaults}}}});
        },
    );
});

describe('normal marker defaults', () => {
    test.each(['line', 'area', 'area-range', 'radar'] as const)(
        '%s inherits defaults for undefined options and empty colors',
        async (type) => {
            const prepared = await getPreparedSeries({
                registry,
                seriesData: [
                    {
                        type,
                        name: 'Inherited',
                        marker: {enabled: undefined, color: undefined, radius: undefined},
                        data: [],
                    },
                    {
                        type,
                        name: 'Empty color',
                        marker: {enabled: false, color: '', radius: 0},
                        data: [],
                    },
                ],
                seriesOptions: {
                    [type]: {
                        marker: {
                            enabled: true,
                            color: '#ffffff',
                            radius: 7,
                            borderWidth: undefined,
                        },
                    },
                },
                colors: ['#3976b5'],
                preparedLegend: {enabled: false} as PreparedLegendOptions,
            });

            expect(prepared).toMatchObject([
                {
                    marker: {
                        states: {
                            normal: {enabled: true, color: '#ffffff', radius: 7, borderWidth: 0},
                        },
                    },
                },
                {marker: {states: {normal: {enabled: false, color: '#ffffff', radius: 0}}}},
            ]);
        },
    );
});
