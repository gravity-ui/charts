import {builtInSeriesRegistry as registry} from '~core/series/seriesRegistry';
import {getClosestPoints} from '~core/utils/get-closest-data';

import type {PreparedLineSeries} from '../../line/prepared-series';
import type {PreparedLineData} from '../../line/types';
import type {PreparedBarXSeries} from '../prepared-series';
import type {PreparedBarXData} from '../types';

test('unequal grouped stacks keep bar and line rows in the same tooltip category', () => {
    const lineSeries = {type: 'line', id: 'line', name: 'Line'} as PreparedLineSeries;
    const bars = [
        {center: 88, width: 20},
        {center: 88, width: 20},
        {center: 112, width: 4},
    ].map(({center, width}, index) => ({
        series: {
            type: 'bar-x',
            id: `bar-${index}`,
            name: `Bar ${index}`,
            stacking: 'normal',
            stackId: index < 2 ? 'left' : 'right',
        } as PreparedBarXSeries,
        data: {x: 'A', y: 50},
        x: center - width / 2,
        y: index === 1 ? 100 : 150,
        width,
        height: 50,
        valueEndPadding: 0,
        borderWidth: 0,
        isStackEnd: false,
        extendsUp: true,
    })) as PreparedBarXData[];
    // A single point drawn as a round dot, so the pointer on it hits the line.
    const line = {
        series: lineSeries,
        points: [{series: lineSeries, data: {x: 'A', y: 140}, x: 100, y: 60}],
        markers: [],
        getSegments: () => [],
        lineWidth: 2,
        linecap: 'round',
    } as unknown as PreparedLineData;
    const chunks = getClosestPoints({
        registry,
        shapesBySeriesType: new Map<string, readonly object[]>([
            ['bar-x', bars],
            ['line', [line]],
        ]),
        position: [100, 60],
        boundsWidth: 400,
        boundsHeight: 400,
        layerIndexes: new Map(),
    });
    expect(new Set(chunks.map((chunk) => chunk.series.name))).toEqual(
        new Set(['Bar 0', 'Bar 1', 'Bar 2', 'Line']),
    );
    expect(chunks.filter((chunk) => chunk.closest).map((chunk) => chunk.series.name)).toEqual([
        'Line',
    ]);
});
