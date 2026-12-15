import {scaleOrdinal} from 'd3-scale';

import {DEFAULT_PALETTE} from '~core/constants';
import type {PreparedLegend} from '~core/series/types';

import type {AreaSeries, LinearGradient} from '../../../types';
import {prepareAreaSeries} from '../prepare-area-series';
import type {AreaPluginOptions} from '../types';

const gradient: LinearGradient = {
    type: 'linear-gradient',
    stops: [
        {offset: 0, color: '#fff'},
        {offset: 1, color: '#000'},
    ],
};

function prepareSeries(series: AreaSeries, seriesOptions?: AreaPluginOptions) {
    return prepareAreaSeries({
        colorScale: scaleOrdinal([] as string[], DEFAULT_PALETTE),
        legend: {} as PreparedLegend,
        colors: [],
        series: [series],
        seriesOptions,
    })[0];
}

describe('prepareAreaSeries color', () => {
    test('inherits fill opacity from area options unless the series overrides it', () => {
        const series: AreaSeries = {type: 'area', name: 'Sales', data: [{x: 0, y: 1}]};
        const options = {area: {opacity: 0.4}};

        expect(prepareSeries(series).opacity).toBe(0.75);
        expect(prepareSeries(series, options).opacity).toBe(0.4);
        expect(prepareSeries(series, {area: {opacity: 0}}).opacity).toBe(0);
        expect(prepareSeries({...series, opacity: 0}, options).opacity).toBe(0);
    });

    test('falls back to the line color for an empty fill color', () => {
        const prepared = prepareSeries({
            type: 'area',
            name: 'Series 1',
            color: '#f00',
            fillColor: '',
            data: [{x: 0, y: 1}],
        });

        expect(prepared.fillColor).toBe('#f00');
        expect(prepared.legend.color).toBe('#f00');
    });

    test('allows a solid fill to override a gradient line independently', () => {
        const prepared = prepareSeries({
            type: 'area',
            name: 'Series 1',
            color: gradient,
            fillColor: '#0f0',
            data: [{x: 0, y: 1}],
        });

        expect(prepared.gradient).toBe(gradient);
        expect(prepared.fillColor).toBe('#0f0');
        expect(prepared.fillGradient).toBeUndefined();
        expect(prepared.legend.color).toBe('#0f0');
    });
});
