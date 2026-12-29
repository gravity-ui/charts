/** @jest-environment jsdom */

import {scaleLinear, scaleLog, scaleOrdinal} from 'd3-scale';

import type {PreparedXAxis, PreparedYAxis} from '~core/axes/types';
import type {PreparedSplit} from '~core/layout/split-types';
import type {PreparedLegend, PreparedSeriesOptions} from '~core/series/types';

import type {LineSeries} from '../../../types';
import {getCurveFactory} from '../../interpolation';
import {getTooltipData} from '../get-tooltip-data';
import {prepareLineData} from '../prepare-data';
import {prepareLineSeries} from '../prepare-line-series';
import {renderLine} from '../renderer';

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

async function prepare(
    values: number[],
    extra: Partial<LineSeries> = {},
    axis: Partial<PreparedYAxis> = {},
) {
    const [item] = await prepareLineData({
        series: prepareLineSeries({
            colorScale: scaleOrdinal([] as string[], ['#000000']),
            colors: [],
            legend: {enabled: false} as PreparedLegend,
            series: [
                {
                    type: 'line',
                    name: 'Line',
                    data: values.map((y, x) => ({x, y, annotation: {label: {text: `${y}`}}})),
                    dataLabels: {enabled: true},
                    marker: {enabled: true},
                    ...extra,
                },
            ],
        }),
        xAxis: {type: 'linear'} as PreparedXAxis,
        xScale: scaleLinear()
            .domain([0, values.length - 1])
            .range([0, (values.length - 1) * 100]),
        yAxis: [{type: 'logarithmic', plotIndex: 0, ...axis}] as PreparedYAxis[],
        yScale: [scaleLog().domain([1, 1000]).range([300, 0])],
        split: {plots: [{top: 0, height: 300}]} as unknown as PreparedSplit,
        isOutsideBounds: () => false,
        getCurveFactory,
    });
    return item;
}

function getPath(item: Awaited<ReturnType<typeof prepare>>) {
    const svg = document.createElementNS(SVG_NAMESPACE, 'svg');
    const plot = document.createElementNS(SVG_NAMESPACE, 'g');
    const labelsPlot = document.createElementNS(SVG_NAMESPACE, 'g');
    svg.append(plot, labelsPlot);
    renderLine({plot, labelsPlot, getCurveFactory}, [item], {} as PreparedSeriesOptions);
    return plot.querySelector('path')?.getAttribute('d');
}

describe('line on a logarithmic Y axis', () => {
    test.each([
        {nullMode: 'skip', value: 0},
        {nullMode: 'connect', value: 0},
        {nullMode: 'skip', value: -5},
        {nullMode: 'connect', value: -5},
    ] as const)(
        'the path breaks at $value and resumes at the next positive point (nullMode: $nullMode)',
        async ({nullMode, value}) => {
            const item = await prepare([10, 100, value, 100, 10], {nullMode});

            expect(getPath(item)).toBe('M0,200L100,100M300,100L400,200');
            expect(item.getSegments().map(({x1, x2}) => [x1, x2])).toEqual([
                [0, 100],
                [300, 400],
            ]);
        },
    );

    test('a non-positive point has no marks but stays in the tooltip data', async () => {
        const item = await prepare([10, 0, 0, -5, 100]);
        const {data} = item.series;

        expect(item.markers.map(({cx, cy}) => [cx, Math.round(cy)])).toEqual([
            [0, 200],
            [400, 100],
        ]);
        expect(item.annotations.map(({x, y}) => [x, Math.round(y)])).toEqual([
            [0, 200],
            [400, 100],
        ]);
        expect(item.svgLabels.map(({text}) => text)).toEqual(['10', '100']);
        expect(
            item
                .getHoverMarkers(data.map((point) => ({data: point, series: {id: item.id}})))
                .map(({cx, cy}) => [cx, Math.round(cy)]),
        ).toEqual([
            [0, 200],
            [400, 100],
        ]);
        const {xLookupPoints} = getTooltipData({
            data: [item],
            position: [0, 0],
            boundsWidth: 400,
            boundsHeight: 300,
            measureDistance: true,
        });
        expect(xLookupPoints?.map((point) => point.data)).toEqual(data);
        expect(xLookupPoints?.every(({distance}) => Number.isFinite(distance))).toBe(true);
    });

    test('a run of zeros stays in the tooltip data with an explicit axis minimum', async () => {
        const item = await prepare([10, 100, 0, 0, 0, 100, 10], {}, {min: 1});
        const {xLookupPoints} = getTooltipData({
            data: [item],
            position: [0, 0],
            boundsWidth: 600,
            boundsHeight: 300,
            measureDistance: false,
        });

        expect(getPath(item)).toBe('M0,200L100,100M500,100L600,200');
        expect(xLookupPoints?.map((point) => point.data)).toEqual(item.series.data);
    });
});
