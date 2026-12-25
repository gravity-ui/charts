import {scaleBand, scaleLinear, scaleOrdinal} from 'd3-scale';

import type {PreparedXAxis, PreparedYAxis} from '~core/axes/types';
import type {ChartScale} from '~core/scales/types';
import type {PreparedLegend} from '~core/series/types';
import {validateData} from '~core/validation';

import {CHART_ERROR_CODE} from '../../../libs';
import {getTooltipData} from '../get-tooltip-data';
import {prepareXRangeData} from '../prepare-data';
import {prepareXRangeSeries} from '../prepare-x-range-series';
import type {XRangeSeries, XRangeSeriesOptions} from '../public-types';

const task: XRangeSeries = {type: 'x-range', name: 'Task', data: [{x0: 1, x1: 4, y: 0}]};
const grouped = {...task, grouping: true};

function categoryScale(bandSize = 100) {
    return scaleBand()
        .domain(['A', 'B'])
        .range([0, 2 * bandSize]);
}

function prepare(
    raw: XRangeSeries[],
    options: XRangeSeriesOptions = {},
    yScale: ChartScale = categoryScale(),
    bounds: Pick<PreparedYAxis, 'min' | 'max'> = {},
) {
    const series = prepareXRangeSeries({
        series: raw,
        seriesOptions: {'x-range': options},
        colors: [],
        colorScale: scaleOrdinal<string, string>().range(['#000']),
        legend: {enabled: false} as PreparedLegend,
    });
    return prepareXRangeData({
        series: series.filter((s) => s.visible),
        options,
        xAxis: {type: 'linear'} as PreparedXAxis,
        xScale: scaleLinear().domain([0, 10]).range([0, 100]),
        yAxis: [
            ('bandwidth' in yScale
                ? {type: 'category', categories: yScale.domain()}
                : {type: 'linear', ...bounds}) as PreparedYAxis,
        ],
        yScale: [yScale],
    });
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
    const shapes = await prepare([
        {...grouped, visible: false},
        {...grouped, data: [{x0: 1, x1: 4, y: 'C'}]},
        {...grouped, data: [{x0: 2, x1: 2, y: 0}]},
        grouped,
    ]);
    expect(shapes).toMatchObject([{y: 25, height: 50}]);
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

test.each([
    {domain: [-0.5, 1], bounds: {}},
    {domain: [-0.5, 1], bounds: {max: 1}},
    {domain: [-1, 0.5], bounds: {min: -1}},
])('a single grouped Y value fits the automatic bounds with $bounds', async ({domain, bounds}) => {
    const scale = scaleLinear().domain(domain).range([150, 0]);
    const [first, second] = await prepare([grouped, grouped], {}, scale, bounds);
    expect(first.y).toBeGreaterThanOrEqual(0);
    expect(first.y + first.height).toBeLessThan(second.y);
    expect(second.y + second.height).toBeLessThanOrEqual(150);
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
