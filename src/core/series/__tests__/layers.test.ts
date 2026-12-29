import {getSeriesPlugin, builtInSeriesRegistry as registry} from '~core/series/seriesRegistry';

import type {ChartSeries} from '../../../types';
import {getSeriesLayers} from '../layers';

const raw: ChartSeries[] = [
    {type: 'line', name: 'A', data: []},
    {type: 'bar-x', name: 'B', data: []},
    {type: 'line', name: 'C', data: []},
    {type: 'bar-x', name: 'D', data: []},
];

afterEach(() => jest.restoreAllMocks());

it('handles empty input without requiring any registered plugins', () => {
    expect(getSeriesLayers([], () => 'unused', registry)).toEqual([]);
});

it.each([
    {name: 'distinct objects', input: raw, expected: [[raw[0]], [raw[1], raw[3]], [raw[2]]]},
    {
        name: 'repeated objects',
        input: [raw[0], raw[1], raw[0]],
        expected: [[raw[0]], [raw[1]], [raw[0]]],
    },
])('groups layers in first-occurrence order with $name', ({input, expected}) => {
    const layers = getSeriesLayers(input, (series, index) => `${series.type}_${index}`, registry);
    expect(new Set(layers.map((layer) => layer.key)).size).toBe(3);
    expect(layers.map((layer) => layer.series)).toEqual(expected);
    expect(layers[0].series[0]).toBe(input[0]);
});

it('groups equal layer keys only within the same series type', () => {
    jest.spyOn(getSeriesPlugin('line', registry).layers, 'getKey').mockReturnValue('bar-x');
    const layers = getSeriesLayers(raw, () => 'unused', registry);
    expect(layers.map((layer) => layer.series)).toEqual([
        [raw[0], raw[2]],
        [raw[1], raw[3]],
    ]);
    expect(layers[0].key).not.toBe(layers[1].key);
});
