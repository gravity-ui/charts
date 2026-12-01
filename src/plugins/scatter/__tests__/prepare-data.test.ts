/** @jest-environment jsdom */

import {scaleLinear, scaleOrdinal} from 'd3-scale';

import type {PreparedXAxis, PreparedYAxis} from '~core/axes/types';
import type {PreparedSplit} from '~core/layout/split-types';
import {DEFAULT_POINT_MARKER_OPTIONS} from '~core/series/constants';
import type {PreparedLegend} from '~core/series/types';
import {getLabelRect} from '~core/utils/labels';
import {getSourcePoint} from '~core/utils/source-point';
import * as textUtils from '~core/utils/text';

import type {ScatterSeries, ScatterSeriesData} from '../../../types';
import {prepareScatterData} from '../prepare-data';
import {prepareScatterSeries} from '../prepare-scatter-series';

async function getLabels(data: ScatterSeriesData[], cluster?: ScatterSeries['cluster']) {
    const series = prepareScatterSeries({
        series: [{type: 'scatter', name: 'Scatter', data, dataLabels: {enabled: true}, cluster}],
        colorScale: scaleOrdinal([] as string[], ['#000']),
        colors: [],
        legend: {enabled: false} as PreparedLegend,
    });

    const result = await prepareScatterData({
        series,
        xAxis: {type: 'linear'} as PreparedXAxis,
        xScale: scaleLinear().domain([0, 10]).range([0, 400]),
        yAxis: [{type: 'linear', plotIndex: 0}] as PreparedYAxis[],
        yScale: [scaleLinear().domain([0, 100]).range([200, 0])],
        split: {plots: [{top: 0, height: 200}]} as PreparedSplit,
        isOutsideBounds: () => false,
        boundsWidth: 400,
        boundsHeight: 200,
    });

    return result.svgLabels;
}

async function getLabelY(point: ScatterSeriesData) {
    const [label] = await getLabels([point]);

    return label.y;
}

describe('prepareScatterData: data labels', () => {
    beforeEach(() => {
        jest.spyOn(textUtils, 'getTextSizeFn').mockReturnValue(async () => ({
            width: 20,
            height: 10,
            hangingOffset: 2,
            inkBounds: {x: 0, width: 20},
        }));
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test.each([
        {title: 'radius 4', radius: 4, expectedOffset: 4},
        {title: 'radius 20', radius: 20, expectedOffset: 20},
        {
            title: 'no point radius (series default)',
            radius: undefined,
            expectedOffset: DEFAULT_POINT_MARKER_OPTIONS.radius,
        },
    ])('shifts the label up by the marker radius for $title', async ({radius, expectedOffset}) => {
        const baseY = await getLabelY({x: 5, y: 50, radius: 0, label: '50'});
        const y = await getLabelY({x: 5, y: 50, radius, label: '50'});

        expect(baseY - y).toBe(expectedOffset);
    });

    test('centers the cluster label box using the measured hanging offset', async () => {
        const [label] = await getLabels(
            [
                {x: 5, y: 50},
                {x: 5, y: 50},
            ],
            {enabled: true, layoutAlgorithm: {gridSize: '100%'}},
        );

        expect(label.size.hangingOffset).toBe(2);
        expect(getLabelRect(label)).toMatchObject({x: 190, y: 95});
    });

    test('offsets labels of points with different radii by the radius difference', async () => {
        const labels = await getLabels([
            {x: 3, y: 50, radius: 4, label: '50'},
            {x: 7, y: 50, radius: 20, label: '50'},
        ]);
        const [small, large] = [...labels].sort((a, b) => a.x - b.x);

        expect(small.y - large.y).toBe(16);
    });
});

test.each([false, true])('preserves raw zero-mode points with clustering enabled=%s', (enabled) => {
    const point: ScatterSeriesData = {x: null, y: null, custom: {id: 'raw'}};
    const [series] = prepareScatterSeries({
        series: [
            {
                type: 'scatter',
                name: 'Scatter',
                data: [point],
                nullMode: 'zero',
                cluster: {enabled},
            },
        ],
        colorScale: scaleOrdinal([] as string[], ['#000']),
        colors: [],
        legend: {enabled: false} as PreparedLegend,
    });

    expect(series.data[0]).toEqual({...point, x: 0, y: 0});
    expect(point).toEqual({x: null, y: null, custom: {id: 'raw'}});
    expect(getSourcePoint(series.data[0])).toBe(point);
});
