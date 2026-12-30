import {scaleBand, scaleLinear, scaleOrdinal} from 'd3-scale';

import type {PreparedXAxis, PreparedYAxis} from '~core/axes/types';
import type {ChartScale} from '~core/scales/types';
import {builtInSeriesRegistry as registry} from '~core/series/seriesRegistry';
import type {PreparedLegend} from '~core/series/types';
import {getOnlyVisibleSeries} from '~core/utils';
import {validateData} from '~core/validation/__tests__/built-in';
import {getZoomedSeriesData} from '~core/zoom/zoom';

import {CHART_ERROR_CODE} from '../../../libs';
import {getTooltipData} from '../get-tooltip-data';
import {prepareXRangeData} from '../prepare-data';
import {prepareXRangeSeries} from '../prepare-x-range-series';
import type {XRangeSeries, XRangeSeriesOptions} from '../public-types';
import type {PreparedXRangeData} from '../types';
import {getXRangeContour} from '../utils';

const task: XRangeSeries = {type: 'x-range', name: 'Task', data: [{x0: 1, x1: 4, y: 0}]};
const grouped = {...task, grouping: true};

function categoryScale(bandSize = 100) {
    return scaleBand()
        .domain(['A', 'B'])
        .range([0, 2 * bandSize]);
}

function prepareChart(
    raw: XRangeSeries[],
    options: XRangeSeriesOptions = {},
    yScale: ChartScale = categoryScale(),
    xScale: ChartScale = scaleLinear().domain([0, 10]).range([0, 100]),
) {
    const xAxis = (
        'bandwidth' in xScale ? {type: 'category', categories: xScale.domain()} : {type: 'linear'}
    ) as PreparedXAxis;
    const yAxis = [
        ('bandwidth' in yScale
            ? {type: 'category', categories: yScale.domain()}
            : {type: 'linear'}) as PreparedYAxis,
    ];
    const series = prepareXRangeSeries({
        series: raw,
        xAxis,
        yAxis,
        seriesOptions: {'x-range': options},
        colors: [],
        colorScale: scaleOrdinal<string, string>().range(['#000']),
        legend: {enabled: false} as PreparedLegend,
    });
    return {series, options, xAxis, xScale, yAxis, yScale: [yScale]};
}

function prepare(raw: XRangeSeries[], options?: XRangeSeriesOptions, yScale = categoryScale()) {
    const chart = prepareChart(raw, options, yScale);
    return prepareXRangeData({...chart, series: getOnlyVisibleSeries(chart.series)});
}

test('only grouped series reserve rows, independent of names and legend groups', async () => {
    const a = {...grouped, legend: {groupId: 'legend'}};
    const result = await prepare([task, a, {...task, grouping: false, groupId: 'dev'}, a]);
    expect(result.map(({y, height}) => [y + height / 2, height])).toEqual([
        [50, 50],
        [27.5, 36],
        [50, 50],
        [72.5, 36],
    ]);
});

test('a shared row keeps overlapping tasks, original dates and paint order', async () => {
    const dev = {
        ...grouped,
        groupId: 'dev',
        data: [
            {x0: 1, x1: 5, y: 'A'},
            {x0: 2, x1: 4, y: 0},
            {x0: 1, x1: 3, y: 'B'},
        ],
    };
    const qa = {...grouped, groupId: 'qa'};
    const actual = {
        ...grouped,
        groupId: 'dev',
        barPadding: 0.6,
        data: [{x0: 3, x1: 6, y: 0}],
    };
    const shapes = await prepare([dev, qa, actual]);
    expect(shapes.map(({x, width, y, height}) => [x, width, y + height / 2, height])).toEqual([
        [10, 40, 27.5, 36],
        [20, 20, 27.5, 36],
        [10, 20, 150, 36],
        [10, 30, 72.5, 36],
        [30, 30, 27.5, 18],
    ]);
    expect(shapes[4].data).toBe(actual.data[0]);
});

test('hidden, off-axis and zero-width intervals do not consume rows', async () => {
    const offAxis = {...grouped, data: [{x0: 1, x1: 4, y: 'C'}]};
    const shapes = await prepare([
        {...grouped, visible: false},
        offAxis,
        offAxis,
        {...grouped, data: [{x0: 2, x1: 2, y: 0}]},
        {...grouped, data: [{x0: 3, x1: 2, y: 0}]},
        grouped,
    ]);
    expect(shapes).toMatchObject([{y: 25, height: 50}]);
});

test('a range crossing the first X category keeps its own row', async () => {
    const chart = prepareChart(
        ['A', 'B'].map((x0) => ({...grouped, data: [{x0, x1: 'B', y: 0}]})),
        {},
        categoryScale(),
        scaleBand().domain(['B', 'C']).range([0, 100]),
    );
    const [first, second] = await prepareXRangeData(chart);
    expect(first).toMatchObject({x: 0, width: 50});
    expect(first.y + first.height).toBeLessThan(second.y);
});

test('padding is applied to the band and then to each row before the height limit', async () => {
    const shapes = await prepare([grouped, {...grouped, barPadding: 0}], {
        groupPadding: 0.2,
        barPadding: 0.5,
        barMaxWidth: 30,
    });
    expect(shapes.map(({y, height}) => [y + height / 2, height])).toEqual([
        [30, 20],
        [70, 30],
    ]);
});

test('borders remain hoverable without bridging the gap between grouped rows', async () => {
    const data = await prepare([grouped, {...grouped, name: 'Other'}], {
        barPadding: 0,
        groupPadding: 0,
        borderWidth: 4,
    });
    const hits = (y: number) =>
        getTooltipData({
            data,
            position: [20, y],
            boundsWidth: 100,
            boundsHeight: 200,
            measureDistance: false,
        }).chunks?.map(({series}) => series.name);
    expect(hits(49)).toEqual(['Task']);
    expect(hits(50)).toEqual([]);
    expect(hits(51)).toEqual(['Other']);
});

function row({y, height}: PreparedXRangeData) {
    return {y, height};
}

function zoom(chart: ReturnType<typeof prepareChart>, min: number) {
    const {preparedShapesSeries} = getZoomedSeriesData({
        registry,
        seriesData: chart.series,
        zoomState: {x: [min, 8]},
    });
    return prepareXRangeData({
        ...chart,
        series: preparedShapesSeries.filter((s) => s.type === 'x-range'),
        xScale: scaleLinear().domain([min, 8]).range([0, 100]),
    });
}

test('X zoom preserves rows when a series leaves one or all categories', async () => {
    const chart = prepareChart([
        {
            ...grouped,
            data: [
                {x0: 1, x1: 2, y: 0},
                {x0: 3, x1: 4, y: 1},
            ],
        },
        {...grouped, name: 'Fixes', data: ['A', 'B'].map((y) => ({x0: 6, x1: 7, y}))},
    ]);
    const before = await prepareXRangeData(chart);
    const fixes = before.filter((d) => d.series.name === 'Fixes').map(row);
    expect(await zoom(chart, 3)).toMatchObject([{series: {name: 'Task'}}, ...fixes]);
    expect(await zoom(chart, 5)).toMatchObject(fixes);
});

test('rows that fit near a fixed edge stay centered on their Y value', async () => {
    const series = {...grouped, data: [{x0: 1, x1: 4, y: 10}]};
    const scale = scaleLinear().domain([0, 100]).range([400, 0]);
    const chart = prepareChart([series, series], {barMaxWidth: 20}, scale);
    Object.assign(chart.yAxis[0], {min: 0, max: 100});
    const [first, second] = await prepareXRangeData(chart);

    expect(first.y).toBeCloseTo(322);
    expect(second.y + second.height).toBeCloseTo(398);
});

test('only the painted overflow shifts rows at a fixed edge, even after X zoom', async () => {
    const fixes = {...grouped, groupId: 'fixes', data: [{x0: 6, x1: 7, y: 0}]};
    const chart = prepareChart(
        [grouped, {...fixes, barPadding: 0.95}, {...grouped, groupId: 'fixes'}],
        {borderWidth: 2},
        scaleLinear().domain([0, 100]).range([200, 0]),
    );
    chart.yAxis[0].min = 0;
    const shapes = await prepareXRangeData(chart);
    const [first, , last] = shapes.map(getXRangeContour);
    expect(last.y + last.height).toBeCloseTo(200);
    expect(first.height).toBe(50);
    expect(first.y + first.height).toBeLessThan(last.y);
    expect(await zoom(chart, 5)).toMatchObject([row(shapes[1])]);
});

test('crowded groups at opposite fixed bounds fit without overlapping', async () => {
    const series = {...grouped, data: [0, 100].map((y) => ({x0: 1, x1: 4, y}))};
    const chart = prepareChart(
        [series, series],
        {borderWidth: 2},
        scaleLinear().domain([0, 100]).range([200, 0]),
    );
    Object.assign(chart.yAxis[0], {min: 0, max: 100});
    const shapes = await prepareXRangeData(chart);
    const bars = shapes.map(getXRangeContour).sort((a, b) => a.y - b.y);
    expect(bars).toHaveLength(4);
    for (const [i, bar] of bars.entries()) {
        expect(bar.height).toBeGreaterThan(0);
        expect(bar.y).toBeGreaterThanOrEqual(0);
        expect(bar.y + bar.height).toBeLessThanOrEqual(200);
        if (i > 0) {
            expect(bars[i - 1].y + bars[i - 1].height).toBeLessThan(bar.y);
        }
    }
});

test('X zoom preserves row spacing on a fixed linear Y scale', async () => {
    const point = {x0: 6, x1: 7, y: 50};
    const chart = prepareChart(
        [
            {...grouped, data: [{x0: 1, x1: 2, y: 60}, point]},
            {...grouped, data: [point]},
        ],
        {},
        scaleLinear().domain([0, 100]).range([200, 0]),
    );
    const before = await prepareXRangeData(chart);
    const after = await zoom(chart, 5);
    expect(after).toMatchObject(before.filter((d) => d.data.y === 50).map(row));
    const single = scaleLinear().domain([50, 50]).range([200, 0]);
    const [bar] = await zoom({...chart, yScale: [single]}, 5);
    expect(bar.height).toBeGreaterThan(0);
});

test.each([0, 0.5, 100])('rows fit a %s px band with extreme padding', async (size) => {
    const shapes = await prepare(
        [grouped, grouped],
        {
            groupPadding: 1,
            barPadding: 1,
            borderWidth: 10,
        },
        categoryScale(size),
    );
    for (const {y, height, borderWidth} of shapes) {
        expect(borderWidth).toBe(0);
        expect(y).toBeGreaterThanOrEqual(0);
        if (size > 0) {
            expect(height).toBeGreaterThan(0);
        } else {
            expect(height).toBe(0);
        }
        expect(y + height).toBeLessThanOrEqual(size);
    }
    expect(shapes[0].y + shapes[0].height).toBeLessThanOrEqual(shapes[1].y);
});

test.each([
    ['grouping', 1],
    ['groupId', false],
    ['barPadding', NaN],
    ['groupPadding', 1.1],
] as [string, unknown][])('rejects invalid %s: %s', (key, value) => {
    const config =
        key === 'groupPadding'
            ? {data: [task], options: {'x-range': {groupPadding: value as number}}}
            : {data: [{...task, [key]: value}]};
    expect(() => validateData({series: config})).toThrow(
        expect.objectContaining({
            code: CHART_ERROR_CODE.INVALID_DATA,
            message: expect.stringContaining(key),
        }),
    );
});
