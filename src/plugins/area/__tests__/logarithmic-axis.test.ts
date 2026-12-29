/** @jest-environment jsdom */

import {scaleLinear, scaleLog, scaleOrdinal} from 'd3-scale';

import type {PreparedXAxis, PreparedYAxis} from '~core/axes/types';
import type {PreparedSplit} from '~core/layout/split-types';
import type {PreparedLegend, PreparedSeriesOptions} from '~core/series/types';

import type {AreaSeries} from '../../../types';
import {prepareAreaSeries} from '../prepare-area-series';
import {prepareAreaData} from '../prepare-data';
import {getAreaProjectionArgs} from '../projection';
import {renderArea} from '../renderer';

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

function prepare(seriesValues: number[][], extra: Partial<AreaSeries> = {}) {
    return prepareAreaData(
        getAreaProjectionArgs({
            series: prepareAreaSeries({
                colorScale: scaleOrdinal([] as string[], ['#000000']),
                colors: [],
                legend: {enabled: false} as PreparedLegend,
                series: seriesValues.map((values, index) => ({
                    type: 'area',
                    name: `Area ${index}`,
                    data: values.map((y, x) => ({x, y})),
                    marker: {enabled: true},
                    ...extra,
                })),
            }),
            xAxis: {type: 'linear'} as PreparedXAxis,
            xScale: scaleLinear().domain([0, 2]).range([0, 200]),
            yAxis: [{type: 'logarithmic', plotIndex: 0}] as PreparedYAxis[],
            yScale: [scaleLog().domain([1, 1000]).range([300, 0])],
            split: {plots: [{top: 0, height: 300}]} as unknown as PreparedSplit,
            isOutsideBounds: () => false,
        }),
    );
}

function getPaths(data: Awaited<ReturnType<typeof prepare>>) {
    const svg = document.createElementNS(SVG_NAMESPACE, 'svg');
    const plot = document.createElementNS(SVG_NAMESPACE, 'g');
    const labelsPlot = document.createElementNS(SVG_NAMESPACE, 'g');
    svg.append(plot, labelsPlot);
    renderArea({plot, labelsPlot}, data, {} as PreparedSeriesOptions, true);
    return Array.from(plot.querySelectorAll('path'), (path) => path.getAttribute('d'));
}

describe('area on a logarithmic Y axis', () => {
    test.each([0, -5])('the path touches the baseline at %s', async (value) => {
        const data = await prepare([[10, value, 100]]);

        expect(getPaths(data)).toEqual([
            'M0,200L100,300L200,100',
            'M0,200L100,300L200,100L200,300L100,300L0,300Z',
        ]);
        expect(data[0].markers.map(({cy}) => cy)).toEqual([200, 300, 100]);
    });

    test('a zero in a stack keeps the offset of the series below it', async () => {
        const [lower, upper] = await prepare(
            [
                [90, 0, 90],
                [10, 10, 10],
            ],
            {stacking: 'normal'},
        );

        expect(lower.points.map(({y, y0}) => [y0, y])).toEqual([
            [300, 200],
            [300, 200],
            [300, 200],
        ]);
        expect(upper.points.map(({y, y0}) => [y0, y])).toEqual([
            [200, 100],
            [200, 200],
            [200, 100],
        ]);
    });
});
