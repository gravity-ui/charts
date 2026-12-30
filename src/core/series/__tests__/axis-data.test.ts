import {createXScale} from '~core/scales/x-scale';
import {createYScale} from '~core/scales/y-scale';
import {prepareAxisLayoutData} from '~core/series/axis-data';
import {builtInSeriesRegistry, getSeriesPlugin} from '~core/series/seriesRegistry';
import {getXAxisTickValues} from '~core/utils/axis/x-axis';
import {getZoomedSeriesData} from '~core/zoom/zoom';

import {getTickValues} from '../../../components/AxisY/utils';

import {axis, prepare} from './fixtures/axis';

test('uses neighbours to scale a crossing segment but counts only samples in the X window for ticks', async () => {
    const seriesData = await prepare([
        {
            type: 'area',
            name: 'A',
            stacking: 'normal',
            data: [
                {x: 0, y: 1},
                {x: 5, y: 2},
                {x: 10, y: 1},
            ],
        },
        {
            type: 'area',
            name: 'B',
            stacking: 'normal',
            data: [
                {x: 0, y: 3},
                {x: 10, y: 3},
            ],
        },
    ]);
    const registry = builtInSeriesRegistry;
    const zoomState = {x: [4, 6] as [number, number]};
    const {preparedSeries, preparedShapesSeries} = getZoomedSeriesData({
        registry,
        seriesData,
        zoomState,
    });
    const data = prepareAxisLayoutData({
        registry,
        series: preparedSeries,
        viewport: {series: preparedShapesSeries, zoomState},
    });

    expect(data.x.getCoordinates()).toEqual([5]);
    const scale = createXScale({
        axis,
        series: data.scaleX,
        boundsWidth: 600,
        zoomStateX: zoomState.x,
    });
    if (!scale) {
        throw new Error('Missing X scale');
    }
    expect(scale.domain()).toEqual([4, 6]);
    const ticks = getXAxisTickValues({axis, scale, series: data.x, labelLineHeight: 12});
    expect(ticks.map((tick) => tick.value)).toEqual([4, 6]);
});

test('reuses plugin policies across scale and tick passes and isolates the next selection', async () => {
    const series = await prepare([
        {
            type: 'line',
            name: 'Line',
            data: [
                {x: 0, y: 1},
                {x: 1, y: 2},
            ],
        },
    ]);
    const line = getSeriesPlugin('line', builtInSeriesRegistry);
    const registry = new Map(builtInSeriesRegistry);
    const getData = jest.fn(({viewport}) => ({values: viewport ? [0, 40] : [1, 2]}));
    registry.set('line', {...line, axes: {y: {getData, getTicks: () => ({values: [10, 30]})}}});
    const viewport = {
        series: series.map((item) =>
            item.type === 'line' ? {...item, data: item.data.slice()} : item,
        ),
        zoomState: {},
    };
    const first = prepareAxisLayoutData({series, registry, viewport});
    registry.set('line', line);
    const next = prepareAxisLayoutData({series, registry});
    for (const boundsHeight of [200, 400]) {
        const scale = createYScale({axis, series: first.scaleY[0], boundsHeight});
        if (!scale) {
            throw new Error('Missing Y scale');
        }
        expect(scale.domain()).toEqual([0, 40]);
        const ticks = getTickValues({scale, axis, series: first.y[0], labelLineHeight: 12});
        expect(ticks.map((tick) => tick.value)).toEqual([10, 30]);
    }
    expect(getData).toHaveBeenCalledTimes(1);
    expect(next.scaleY[0].domainValues).toEqual([1, 2]);
});

test('uses plugin coordinates from samples when shapes include neighbours', async () => {
    const seriesData = await prepare([
        {
            type: 'line',
            name: 'Line',
            data: [
                {x: 0, y: 100},
                {x: 5, y: 1},
                {x: 10, y: 100},
            ],
        },
    ]);
    const zoomState = {x: [4, 6] as [number, number]};
    const registry = new Map(builtInSeriesRegistry);
    const {preparedSeries, preparedShapesSeries} = getZoomedSeriesData({
        registry,
        seriesData,
        zoomState,
    });
    registry.set('line', {
        ...getSeriesPlugin('line', registry),
        axes: {
            y: {
                getData: ({series}) => ({
                    values: series.flatMap((item) =>
                        item.type === 'line' ? item.data.map((point) => Number(point.y) * 2) : [],
                    ),
                }),
            },
        },
    });
    const {scaleY} = prepareAxisLayoutData({
        registry,
        series: preparedSeries,
        viewport: {series: preparedShapesSeries, zoomState},
    });
    expect(scaleY[0].domainValues).toEqual([2]);
});

test('keeps the overview domain independent of the series selected for measurement', async () => {
    const [first, second] = await prepare([
        {type: 'line', name: 'First', data: [{x: 0, y: 1}]},
        {type: 'line', name: 'Second', data: [{x: 20, y: 10}]},
    ]);
    const series = [first, {...second, visible: false}];
    const args = {series, registry: builtInSeriesRegistry};
    const chart = prepareAxisLayoutData(args);
    const slider = prepareAxisLayoutData({...args, sliderSeries: [first]});
    expect(chart.scaleX.domainValues).toEqual([0]);
    expect(slider.scaleX.domainValues).toEqual([0, 20]);
    expect(slider.measurements.flatMap((group) => group.series)).toEqual([first]);
});
