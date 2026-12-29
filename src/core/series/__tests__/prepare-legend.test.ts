import {prepareAxisLayoutData} from '~core/series/axis-data';
import {builtInSeriesRegistry as registry} from '~core/series/seriesRegistry';

import type {ChartData, ChartLegend} from '../../../types';
import {getChartDimensions} from '../../layout/chart-dimensions';
import {finalizePreparedLegend, getPreparedLegend} from '../prepare-legend';
import {getPreparedSeries} from '../prepareSeries';

const mockMeasureText = jest.fn(async (text: string) => ({
    width: text.length * 10,
    height: 14,
    hangingOffset: 2,
}));

const mockMeasureLabels = jest.fn(async ({labels}: {labels: string[]}) => ({
    maxWidth: Math.max(...labels.map((label) => label.length * 10)),
    maxHeight: 14,
}));

jest.mock('../../utils', () => ({
    ...jest.requireActual('../../utils'),
    getTextSizeFn: () => mockMeasureText,
    getLabelsSize: (...args: Parameters<typeof mockMeasureLabels>) => mockMeasureLabels(...args),
}));

const chartWidth = 1000;
const chartMargin = {left: 10, right: 30, top: 10, bottom: 10};

interface PrepareLegendOptions {
    width?: number;
    height?: number;
    names?: string[];
    seriesData?: ChartData['series']['data'];
}

async function prepareLegend(
    legend: ChartLegend,
    {
        width = chartWidth,
        height = 400,
        names = ['A'.repeat(20), 'B'.repeat(20), 'C'.repeat(100)],
        seriesData = [{type: 'pie', data: names.map((name) => ({name, value: 1}))}],
    }: PrepareLegendOptions = {},
) {
    const preparedLegend = await getPreparedLegend({
        registry,
        legend,
        series: seriesData,
        chartWidth: width,
        chartMargin,
    });
    const resolvedWidthBeforeLayout = preparedLegend.resolvedWidth;
    const series = await getPreparedSeries({
        registry,
        seriesData,
        seriesOptions: undefined,
        colors: ['red'],
        preparedLegend,
    });
    Object.freeze(preparedLegend.title);
    Object.freeze(preparedLegend);
    const components = await finalizePreparedLegend({
        chartWidth: width,
        chartHeight: height,
        chartMargin,
        series,
        preparedLegend,
    });
    expect(preparedLegend.resolvedWidth).toBe(resolvedWidthBeforeLayout);

    return {series, ...components};
}

describe.each(['left', 'right', 'top', 'bottom'] as const)(
    'discrete legend width, position=%s',
    (position) => {
        test.each([false, true])(
            'uses the width for layout and truncation (html=%s)',
            async (html) => {
                for (const width of [230, 600]) {
                    const legend = Object.freeze({enabled: true, position, width, html});
                    const {legendConfig, legendItems, preparedLegend, series} =
                        await prepareLegend(legend);

                    expect(legendConfig.width).toBe(width);
                    expect(legendConfig.maxWidth).toBe(width);
                    expect(preparedLegend.resolvedWidth).toBe(width);
                    expect(legendItems.map((line) => line.length)).toEqual(
                        width === 230 ? [1, 1, 1] : [2, 1],
                    );
                    for (const line of legendItems) {
                        const lineWidth = line.reduce(
                            (sum, item) =>
                                sum + item.textWidth + item.symbol.bboxWidth + item.symbol.padding,
                            (line.length - 1) * preparedLegend.itemDistance,
                        );
                        expect(lineWidth).toBeLessThanOrEqual(width);
                    }
                    const longItem = legendItems.flat()[2];
                    expect(longItem.overflowed).toBe(true);
                    expect(longItem.name).toBe('C'.repeat(100));
                    if (html) {
                        expect(longItem.text).toBe(longItem.name);
                        expect(longItem.textWidth).toBe(
                            width - longItem.symbol.bboxWidth - longItem.symbol.padding,
                        );
                    } else {
                        expect(longItem.text.endsWith('…')).toBe(true);
                        expect(longItem.text.length).toBeLessThan(longItem.name.length);
                    }

                    const isVertical = position === 'left' || position === 'right';
                    const dimensions = getChartDimensions({
                        height: 400,
                        width: chartWidth,
                        margin: chartMargin,
                        preparedLegend,
                        hasAxisRelatedSeries: prepareAxisLayoutData({series: series, registry})
                            .hasAxisRelatedSeries,
                        preparedXAxis: null,
                        preparedYAxis: null,
                        legendConfig,
                    });
                    expect(dimensions.boundsWidth).toBe(
                        chartWidth -
                            chartMargin.left -
                            chartMargin.right -
                            (isVertical ? width + preparedLegend.margin : 0),
                    );
                    if (isVertical) {
                        expect(legendConfig.offset.left).toBe(
                            position === 'left'
                                ? chartMargin.left
                                : chartWidth - chartMargin.right - width,
                        );
                    }
                    expect(legend.width).toBe(width);
                }
            },
        );

        test('preserves automatic sizing when width is omitted', async () => {
            const {legendConfig, preparedLegend} = await prepareLegend({enabled: true, position});
            const availableWidth = chartWidth - chartMargin.left - chartMargin.right;
            const expectedWidth =
                position === 'left' || position === 'right'
                    ? (availableWidth - 15) / 2
                    : availableWidth;
            expect(legendConfig.width).toBe(expectedWidth);
            expect(legendConfig.maxWidth).toBe(expectedWidth);
            expect(preparedLegend.resolvedWidth).toBe(expectedWidth);
        });

        test.each<ChartLegend['width']>([2000, '100%', '150%'])(
            'caps an explicit width to the space available for the legend (%s)',
            async (width) => {
                const {legendConfig, legendItems, preparedLegend, series} = await prepareLegend({
                    enabled: true,
                    position,
                    width,
                });
                const availableWidth = chartWidth - chartMargin.left - chartMargin.right;
                const sideLegend = position === 'left' || position === 'right';
                const legendSpace = availableWidth - (sideLegend ? preparedLegend.margin : 0);
                expect(preparedLegend.resolvedWidth).toBe(legendSpace);
                expect(legendConfig.width).toBe(legendSpace);
                expect(legendConfig.maxWidth).toBe(legendSpace);
                expect(legendConfig.offset.left).toBeGreaterThanOrEqual(chartMargin.left);
                const longItem = legendItems.flat()[2];
                expect(
                    longItem.textWidth + longItem.symbol.bboxWidth + longItem.symbol.padding,
                ).toBeLessThanOrEqual(legendSpace);

                const {boundsWidth} = getChartDimensions({
                    height: 400,
                    width: chartWidth,
                    margin: chartMargin,
                    preparedLegend,
                    hasAxisRelatedSeries: prepareAxisLayoutData({series: series, registry})
                        .hasAxisRelatedSeries,
                    preparedXAxis: null,
                    preparedYAxis: null,
                    legendConfig,
                });
                expect(boundsWidth).toBe(sideLegend ? 0 : availableWidth);
            },
        );

        test.each([
            {width: 0, containerWidth: 1000},
            {width: 600, containerWidth: 20},
            {width: undefined, containerWidth: 20},
        ])('keeps empty legend geometry nonnegative (%j)', async ({width, containerWidth}) => {
            const {legendConfig, legendItems, preparedLegend} = await prepareLegend(
                {enabled: true, position, width},
                {width: containerWidth},
            );
            expect(preparedLegend.resolvedWidth).toBe(0);
            expect(legendConfig.width).toBe(0);
            expect(legendConfig.maxWidth).toBe(0);
            expect(legendConfig.height).toBe(0);
            expect(legendItems).toEqual([]);
        });
    },
);

test.each(['left', 'center', 'right'] as const)(
    'aligns the fixed-width horizontal legend to the %s',
    async (align) => {
        const {legendConfig} = await prepareLegend({enabled: true, width: 230, align});
        const remainingWidth = chartWidth - chartMargin.left - chartMargin.right - 230;
        const alignmentOffset = {left: 0, center: remainingWidth / 2, right: remainingWidth};
        expect(legendConfig.offset.left).toBe(chartMargin.left + alignmentOffset[align]);
    },
);

test('does not produce negative HTML label widths when the legend is narrower than its symbol', async () => {
    const {legendItems} = await prepareLegend({enabled: true, width: 10, html: true});
    expect(legendItems.flat().map((item) => item.textWidth)).toEqual([0, 0, 0]);
});

test.each([
    {align: 'left', justifyContent: 'start', expectedLeft: [0, 0]},
    {align: 'center', justifyContent: 'start', expectedLeft: [0, 0]},
    {align: 'right', justifyContent: 'start', expectedLeft: [0, 0]},
    {align: 'left', justifyContent: 'center', expectedLeft: [0, 0]},
    {align: 'center', justifyContent: 'center', expectedLeft: [14.5, 39.5]},
    {align: 'right', justifyContent: 'center', expectedLeft: [29, 79]},
] as const)(
    'aligns horizontal rows with align=$align and justifyContent=$justifyContent',
    async ({align, justifyContent, expectedLeft}) => {
        const {preparedLegend} = await prepareLegend(
            {enabled: true, layout: 'horizontal', width: 150, align, justifyContent},
            {
                seriesData: [
                    {type: 'line', name: 'Long label', data: []},
                    {type: 'line', name: 'Short', data: []},
                ],
            },
        );

        expect(preparedLegend.rows.map((row) => row.width)).toEqual([121, 71]);
        expect(preparedLegend.rows.map((row) => row.left)).toEqual(expectedLeft);
    },
);

test('keeps a symbol wider than the legend on a nonempty row with an empty label', async () => {
    const {legendItems, preparedLegend} = await prepareLegend(
        {enabled: true, width: 5},
        {seriesData: [{type: 'line', name: '', data: []}]},
    );
    expect(legendItems.map((row) => row.length)).toEqual([1]);
    expect(preparedLegend.rows[0].width).toBeGreaterThan(5);
    expect(preparedLegend.rows[0].left).toBe(0);
});

test('keeps automatic side legend width nonnegative when its margin exceeds the available width', async () => {
    const {legendConfig, legendItems} = await prepareLegend(
        {enabled: true, position: 'left'},
        {width: 50},
    );
    expect(legendConfig.width).toBe(0);
    expect(legendItems).toEqual([]);
});

test.each([undefined, 0, 230, 2000])(
    'preserves the continuous gradient width and its available alignment space (width=%s)',
    async (width) => {
        for (const position of ['left', 'right', 'top', 'bottom'] as const) {
            const {legendConfig, preparedLegend} = await prepareLegend({
                enabled: true,
                type: 'continuous',
                position,
                width,
            });
            const availableWidth = chartWidth - chartMargin.left - chartMargin.right;
            const isVertical = position === 'left' || position === 'right';
            expect(legendConfig.width).toBe(width ?? 200);
            expect(legendConfig.maxWidth).toBe(isVertical ? (width ?? 200) : availableWidth);
            expect(legendConfig.offset.left).toBe(
                position === 'right'
                    ? chartWidth - chartMargin.right - (width ?? 200)
                    : chartMargin.left,
            );
            expect(preparedLegend.resolvedWidth).toBe(width ?? 200);
        }
    },
);

describe('content-based legend width', () => {
    test('limits horizontal side rows by default and lets explicit maxWidth use more space', async () => {
        const names = Array.from({length: 12}, (_, index) => `Series ${index + 1}`);
        const defaultLegend = await prepareLegend({enabled: true, position: 'left'}, {names});
        const automatic = await prepareLegend(
            {enabled: true, position: 'left', width: 'auto'},
            {names},
        );
        const wider = await prepareLegend(
            {enabled: true, position: 'left', width: 'auto', maxWidth: 800},
            {names},
        );

        expect(automatic.legendConfig.width).toBeLessThanOrEqual(defaultLegend.legendConfig.width);
        expect(automatic.legendItems.length).toBeGreaterThan(1);
        expect(wider.legendConfig.width).toBeGreaterThan(defaultLegend.legendConfig.width);
        expect(wider.legendConfig.width).toBeLessThanOrEqual(800);
    });

    test.each([
        {align: 'left', expectedLeft: 0},
        {align: 'center', expectedLeft: 61},
        {align: 'right', expectedLeft: 122},
    ] as const)(
        'aligns vertical rows within the final automatic width ($align)',
        async ({align, expectedLeft}) => {
            const {preparedLegend, legendConfig} = await prepareLegend(
                {
                    enabled: true,
                    position: 'left',
                    layout: 'vertical',
                    width: 'auto',
                    align,
                    title: {text: 'Legend title wider than rows'},
                },
                {
                    seriesData: [
                        {
                            type: 'line',
                            name: 'Short',
                            data: [],
                            legend: {symbol: {width: 30, padding: 8}},
                        },
                        {
                            type: 'scatter',
                            name: 'Longer label',
                            data: [],
                            legend: {symbol: {width: 8}},
                        },
                    ],
                },
            );
            expect(legendConfig.width).toBe(280);
            expect(preparedLegend.rows.map((row) => row.width)).toEqual([88, 158]);
            expect(preparedLegend.rows.map((row) => row.left)).toEqual([
                expectedLeft,
                expectedLeft,
            ]);
            expect(preparedLegend.rows.map((row) => row.items[0].textLeft)).toEqual([38, 38]);
        },
    );

    test('keeps an oversized symbol at the left edge of a capped automatic legend', async () => {
        const {preparedLegend} = await prepareLegend(
            {
                enabled: true,
                position: 'left',
                layout: 'vertical',
                width: 'auto',
                maxWidth: 10,
                align: 'right',
            },
            {
                seriesData: [
                    {
                        type: 'line',
                        name: 'Short',
                        data: [],
                        legend: {symbol: {width: 30, padding: 8}},
                    },
                ],
            },
        );
        expect(preparedLegend.resolvedWidth).toBe(10);
        expect(preparedLegend.rows[0]).toMatchObject({
            left: 0,
            width: 38,
            items: [{symbolLeft: 0, textLeft: 38}],
        });
    });

    test('includes the title and truncates it without changing the config', async () => {
        const legend: ChartLegend = {
            enabled: true,
            position: 'left',
            width: 'auto',
            title: {text: 'Legend title'},
        };
        const {legendConfig, preparedLegend} = await prepareLegend(legend, {
            names: ['A'],
        });
        expect(legendConfig.width).toBe(120);
        expect(legendConfig.height).toBe(14 + 14 + 4);
        expect(preparedLegend.title.resolvedText).toBe('Legend title');
        const capped = await prepareLegend({...legend, maxWidth: 80}, {names: ['A']});
        expect(capped.legendConfig.width).toBe(80);
        expect(capped.preparedLegend.title.resolvedWidth).toBeLessThanOrEqual(80);
        expect(capped.preparedLegend.title.resolvedText.endsWith('…')).toBe(true);
        expect(legend.title?.text).toBe('Legend title');
    });

    test('includes the paginator when it is wider than any row', async () => {
        const {legendConfig} = await prepareLegend(
            {enabled: true, position: 'left', width: 'auto', layout: 'vertical'},
            {names: Array(20).fill('A'), height: 80},
        );
        expect(legendConfig.pagination?.pages.length).toBeGreaterThan(1);
        expect(legendConfig.width).toBe(50); // two arrows and the widest n/n counter
    });

    test('measures rows on every page', async () => {
        const {legendConfig, legendItems} = await prepareLegend(
            {enabled: true, position: 'left', width: 'auto', layout: 'vertical'},
            {names: ['A', 'B', 'C', 'D', 'Longest label'], height: 80},
        );
        expect(legendConfig.pagination?.pages.length).toBeGreaterThan(1);
        const widest = legendItems[legendItems.length - 1][0];
        expect(legendConfig.width).toBeCloseTo(
            widest.textWidth + widest.symbol.bboxWidth + widest.symbol.padding,
        );
    });

    test.each([{names: []}, {width: 0, names: ['A']}, {width: 20, names: ['A']}])(
        'handles empty content or unavailable space (%j)',
        async ({width, names}) => {
            const {legendConfig, legendItems} = await prepareLegend(
                {enabled: true, position: 'left', width: 'auto'},
                {width, names},
            );
            expect(legendConfig.width).toBe(0);
            expect(legendConfig.height).toBe(0);
            expect(legendItems).toEqual([]);
        },
    );

    test.each([undefined, 2000, '200%'])(
        'never exceeds available space (maxWidth=%s)',
        async (maxWidth) => {
            const {legendConfig} = await prepareLegend({
                enabled: true,
                position: 'right',
                width: 'auto',
                maxWidth,
            });
            expect(legendConfig.width).toBeLessThanOrEqual(945);
            expect(legendConfig.width).toBeGreaterThan(0);
        },
    );
});

describe('legend maxWidth', () => {
    test.each([
        {maxWidth: 120, width: undefined, expected: 120},
        {maxWidth: '120px', width: undefined, expected: 120},
        {maxWidth: '12.5%', width: undefined, expected: 120},
        {maxWidth: 120, width: 600, expected: 120},
        {maxWidth: 120, width: 80, expected: 80},
    ])(
        'caps default and explicit widths without changing config (%j)',
        async ({maxWidth, width, expected}) => {
            const legend = Object.freeze({
                enabled: true,
                position: 'left' as const,
                width,
                maxWidth,
            });
            const {legendConfig, preparedLegend} = await prepareLegend(legend);
            expect(legendConfig.width).toBe(expected);
            expect(preparedLegend.maxWidth).toBe(maxWidth);
            expect(preparedLegend.width).toBe(width);
            expect(legend).toEqual({enabled: true, position: 'left', width, maxWidth});
        },
    );

    test('zero maxWidth hides discrete legend content', async () => {
        const {legendConfig, legendItems} = await prepareLegend({
            enabled: true,
            position: 'right',
            maxWidth: 0,
        });
        expect(legendConfig.width).toBe(0);
        expect(legendConfig.height).toBe(0);
        expect(legendItems).toEqual([]);
    });

    test.each([
        'invalid',
        '0garbagepx',
        '10garbage%',
        ' 10px',
        '1e2px',
        '10px\n',
        -10,
        '-10px',
        '-10%',
        NaN,
        Infinity,
    ])('ignores invalid limits (%s)', async (maxWidth) => {
        const {legendConfig, legendItems} = await prepareLegend({
            enabled: true,
            position: 'left',
            maxWidth,
        });
        expect(legendConfig.width).toBe(472.5);
        expect(legendItems.length).toBeGreaterThan(0);
    });

    test('a nonlimiting maxWidth leaves a continuous title intact', async () => {
        const legend: ChartLegend = {
            enabled: true,
            type: 'continuous',
            position: 'bottom',
            title: {text: 'Long continuous legend title'},
        };
        const withoutLimit = await prepareLegend(legend);
        const nonlimiting = await prepareLegend({...legend, maxWidth: 1000});
        const limited = await prepareLegend({...legend, maxWidth: 100});

        expect(nonlimiting.preparedLegend.title.resolvedText).toBe(
            withoutLimit.preparedLegend.title.resolvedText,
        );
        expect(nonlimiting.legendConfig.width).toBe(withoutLimit.legendConfig.width);
        expect(limited.preparedLegend.title.resolvedText).not.toBe(legend.title?.text);
        expect(limited.preparedLegend.title.resolvedWidth).toBeLessThanOrEqual(100);
    });

    test('a nonlimiting maxWidth leaves discrete title placement unchanged', async () => {
        const legend: ChartLegend = {
            enabled: true,
            position: 'left',
            title: {text: 'Legend title'},
        };
        const withoutLimit = await prepareLegend(legend, {names: ['A', 'B']});
        const nonlimiting = await prepareLegend({...legend, maxWidth: 1000}, {names: ['A', 'B']});

        expect(withoutLimit.preparedLegend.titleHeight).toBeGreaterThan(0);
        expect(nonlimiting.preparedLegend.titleHeight).toBe(
            withoutLimit.preparedLegend.titleHeight,
        );
        expect(nonlimiting.legendConfig.height).toBe(withoutLimit.legendConfig.height);
        expect(nonlimiting.preparedLegend.rows).toEqual(withoutLimit.preparedLegend.rows);
    });

    test('truncates an oversized discrete title without maxWidth', async () => {
        const text = 'A long title that cannot fit beside the plot '.repeat(3);
        const legend: ChartLegend = {enabled: true, position: 'left', title: {text}};
        const {preparedLegend, legendConfig} = await prepareLegend(legend, {names: ['A', 'B']});

        expect(preparedLegend.title.resolvedText).not.toBe(text);
        expect(preparedLegend.title.resolvedWidth).toBeLessThanOrEqual(legendConfig.width);
        expect(preparedLegend.titleHeight).toBeGreaterThan(0);
        expect(legend.title?.text).toBe(text);
    });

    test('a nonlimiting maxWidth does not change an explicit side width', async () => {
        const legend: ChartLegend = {enabled: true, position: 'left', width: '100%'};
        const withoutLimit = await prepareLegend(legend);
        const nonlimiting = await prepareLegend({...legend, maxWidth: 1000});

        expect(withoutLimit.legendConfig.width).toBe(945);
        expect(nonlimiting.legendConfig.width).toBe(withoutLimit.legendConfig.width);
    });

    test.each([
        {type: 'discrete', position: 'left', containerWidth: 100, expected: 45},
        {type: 'discrete', position: 'bottom', containerWidth: 100, expected: 60},
        {type: 'continuous', position: 'left', containerWidth: 100, expected: 45},
        {type: 'continuous', position: 'bottom', containerWidth: 100, expected: 60},
        {type: 'discrete', position: 'left', containerWidth: 20, expected: 0},
        {type: 'continuous', position: 'bottom', containerWidth: 0, expected: 0},
    ] as const)(
        'caps oversized widths to available space (%j)',
        async ({type, position, containerWidth, expected}) => {
            const {legendConfig} = await prepareLegend(
                {enabled: true, type, position, width: 2000, maxWidth: 120},
                {width: containerWidth},
            );
            expect(legendConfig.width).toBe(expected);
        },
    );

    test.each([
        {position: 'left', width: undefined, maxWidth: 120, expected: 120, alignmentWidth: 120},
        {position: 'right', width: 80, maxWidth: 120, expected: 80, alignmentWidth: 80},
        {position: 'top', width: 80, maxWidth: 120, expected: 80, alignmentWidth: 960},
        {position: 'bottom', width: 500, maxWidth: 120, expected: 120, alignmentWidth: 960},
        {position: 'left', width: 600, maxWidth: 800, expected: 600, alignmentWidth: 600},
    ] as const)(
        'caps continuous gradients (%j)',
        async ({position, width, maxWidth, expected, alignmentWidth}) => {
            const {legendConfig} = await prepareLegend({
                enabled: true,
                type: 'continuous',
                position,
                width,
                maxWidth,
            });
            expect(legendConfig.width).toBe(expected);
            expect(legendConfig.maxWidth).toBe(alignmentWidth);
        },
    );
});

test.each([
    {enabled: true, title: undefined, expectedHeight: 30},
    {enabled: true, title: {text: 'Scale', margin: 6}, expectedHeight: 50},
    {enabled: false, title: {text: 'Scale', margin: 6}, expectedHeight: 0},
])('preserves continuous legend height (%j)', async ({enabled, title, expectedHeight}) => {
    const {preparedLegend, legendConfig} = await prepareLegend({
        enabled,
        type: 'continuous',
        title,
    });

    expect(preparedLegend.height).toBe(expectedHeight);
    expect(legendConfig.height).toBe(expectedHeight);
});

describe('vertical legend layout', () => {
    test('wraps labels within the shared symbol column and recomputes paginated row heights', async () => {
        const {preparedLegend, legendItems, legendConfig} = await prepareLegend(
            {
                enabled: true,
                layout: 'vertical',
                position: 'left',
                width: 130,
                itemMaxRowCount: 20,
                title: {text: 'Legend', margin: 8},
            },
            {
                height: 112,
                seriesData: [
                    {
                        type: 'line',
                        name: 'A'.repeat(20),
                        data: [],
                        legend: {symbol: {width: 30, padding: 10}},
                    },
                    {
                        type: 'line',
                        name: 'B'.repeat(100),
                        data: [],
                        legend: {symbol: {width: 10, padding: 2}},
                    },
                ],
            },
        );

        expect(preparedLegend.rows.map((row) => row.items[0].textLeft)).toEqual([40, 40]);
        expect(legendItems.flat().map((item) => item.textRows?.length)).toEqual([3, 4]);
        expect(preparedLegend.rows.map((row) => row.height)).toEqual([42, 56]);
        expect(preparedLegend.rows.map((row) => row.top)).toEqual([0, 42]);
        expect(legendConfig.pagination?.pages).toEqual([
            {start: 0, end: 1},
            {start: 1, end: 2},
        ]);
        expect(preparedLegend.height).toBe(92);
        for (const item of legendItems.flat()) {
            expect(item.textWidth).toBeLessThanOrEqual(90);
        }
        expect(legendItems[1][0].textRows?.[3].endsWith('…')).toBe(true);
    });

    test.each(['triangle', 'triangle-down', 'diamond'] as const)(
        'fits six %s markers without pagination at height 200',
        async (symbolType) => {
            const {legendConfig, preparedLegend} = await prepareLegend(
                {enabled: true, layout: 'vertical', position: 'left'},
                {
                    height: 200,
                    seriesData: Array.from({length: 6}, (_, i) => ({
                        type: 'scatter',
                        name: `Item ${i}`,
                        symbolType,
                        legend: {symbol: {width: 20}},
                        data: [{x: i, y: i}],
                    })),
                },
            );
            expect(preparedLegend.rows).toHaveLength(6);
            expect(preparedLegend.height).toBeLessThanOrEqual(180);
            expect(legendConfig.pagination).toBeUndefined();
        },
    );

    test.each([false, true])('includes large symbols in row heights (html=%s)', async (html) => {
        const {preparedLegend, legendItems} = await prepareLegend(
            {enabled: true, layout: 'vertical', html},
            {
                seriesData: [
                    {
                        type: 'pie',
                        legend: {symbol: {width: 20}},
                        data: [
                            {name: 'Large', value: 1},
                            {name: 'Small', value: 1, legend: {symbol: {width: 8}}},
                            {name: 'Larger', value: 1, legend: {symbol: {width: 30}}},
                        ],
                    },
                ],
            },
        );
        const heights = [40 / Math.sqrt(Math.PI), 14, 60 / Math.sqrt(Math.PI)];
        let top = 0;
        preparedLegend.rows.forEach((row, i) => {
            expect(row.height).toBeCloseTo(heights[i]);
            expect(row.top).toBeCloseTo(top);
            top += heights[i];
        });
        expect(preparedLegend.height).toBeCloseTo(top);
        // Text measurements remain separate for vertical alignment within taller rows.
        expect(legendItems.flat().map((item) => item.height)).toEqual([14, 14, 14]);
    });

    test.each([0, -10, 10, 100, 2000])(
        'paginates large symbols with legend width %s',
        async (width) => {
            const {preparedLegend, legendConfig} = await prepareLegend(
                {enabled: true, layout: 'vertical', position: 'left', width},
                {
                    height: 100,
                    seriesData: [
                        {
                            type: 'pie',
                            legend: {symbol: {width: 20}},
                            data: Array.from({length: 4}, (_, i) => ({
                                name: `Item ${i}`,
                                value: 1,
                            })),
                        },
                    ],
                },
            );
            if (width === 0) {
                expect(preparedLegend.rows).toEqual([]);
                expect(preparedLegend.height).toBe(0);
                expect(legendConfig.pagination).toBeUndefined();
                return;
            }
            expect(legendConfig.pagination?.pages).toEqual([
                {start: 0, end: 2},
                {start: 2, end: 4},
            ]);
            for (const page of legendConfig.pagination?.pages ?? []) {
                const height = preparedLegend.rows
                    .slice(page.start, page.end)
                    .reduce((sum, row) => sum + row.height, 0);
                expect(height + preparedLegend.lineHeight).toBeLessThanOrEqual(
                    preparedLegend.height,
                );
            }
            expect(preparedLegend.resolvedWidth).toBe(
                width < 0 ? (960 - 15) / 2 : Math.min(width, 960 - 15),
            );
            expect(preparedLegend.rows.every((row) => row.left >= 0)).toBe(true);
        },
    );

    test.each<[number, boolean, number]>([
        [0, false, 0],
        [10, false, 0],
        // 10px is available, but not even one 14px text line fits: the legend stays hidden.
        [30, false, 0],
        [100, false, 80],
        [100, true, 80],
    ])(
        'keeps an oversized row without a single-page paginator at chart height %s (html=%s)',
        async (height, html, expectedHeight) => {
            const {preparedLegend, legendConfig, legendItems} = await prepareLegend(
                {enabled: true, layout: 'vertical', position: 'left', html},
                {
                    height,
                    seriesData: [{type: 'line', name: 'Tall', data: [], lineWidth: 120}],
                },
            );
            expect(legendItems.map((row) => row.length)).toEqual([1]);
            expect(preparedLegend.rows[0].height).toBe(120);
            expect(legendConfig.pagination).toBeUndefined();
            // Without a paginator the row may use the whole available height,
            // not only a whole number of text lines.
            expect(preparedLegend.height).toBe(expectedHeight);
            expect(legendConfig.height).toBe(expectedHeight);
        },
    );

    test('gives a single tall row every text line and the full available height', async () => {
        // Six 14px text lines fit into 84px, but the 91px marker does not,
        // so the row is clipped instead of reserving a line for a paginator.
        const {preparedLegend, legendConfig, legendItems} = await prepareLegend(
            {enabled: true, layout: 'vertical', position: 'left', width: 250, itemMaxRowCount: 10},
            {
                height: 104,
                seriesData: [
                    {
                        type: 'scatter',
                        name: 'A\nB\nC\nD\nE\nF',
                        symbolType: 'square',
                        legend: {symbol: {width: 91}},
                        data: [{x: 0, y: 1}],
                    },
                ],
            },
        );
        expect(legendConfig.pagination).toBeUndefined();
        expect(preparedLegend.rows[0].height).toBe(91);
        expect(legendItems[0][0].textRows).toEqual(['A', 'B', 'C', 'D', 'E', 'F']);
        expect(legendItems[0][0].height).toBe(6 * 14);
        expect(preparedLegend.height).toBe(84);
    });

    test('includes line stroke width in row heights', async () => {
        const {preparedLegend} = await prepareLegend(
            {enabled: true, layout: 'vertical'},
            {
                seriesData: [{type: 'line', name: 'Thick line', data: [], lineWidth: 24}],
            },
        );
        expect(preparedLegend.rows[0].height).toBe(24);
        expect(preparedLegend.height).toBe(24);
    });

    test.each(['left', 'right', 'top', 'bottom'] as const)(
        'prepares one aligned item per row independently of width and output (%s)',
        async (position) => {
            for (const html of [false, true]) {
                for (const width of [230, 600, 2000]) {
                    const legend = Object.freeze({
                        enabled: true,
                        layout: 'vertical' as const,
                        position,
                        width,
                        html,
                    });
                    const {legendItems, preparedLegend} = await prepareLegend(legend);
                    expect(legendItems.map((line) => line.length)).toEqual([1, 1, 1]);
                    expect(legendItems.flat().map((item) => item.name)).toEqual([
                        'A'.repeat(20),
                        'B'.repeat(20),
                        'C'.repeat(100),
                    ]);
                    const rows = preparedLegend.rows;
                    expect(rows.map((row) => row.top)).toEqual([0, 14, 28]);
                    expect(rows.map((row) => row.height)).toEqual([14, 14, 14]);
                    expect(new Set(rows.map((row) => row.left)).size).toBe(1);
                    expect(new Set(rows.map((row) => row.items[0].textLeft)).size).toBe(1);
                    expect(preparedLegend.height).toBe(42);
                    const availableWidth = position === 'left' || position === 'right' ? 945 : 960;
                    expect(preparedLegend.resolvedWidth).toBe(Math.min(width, availableWidth));
                    expect(legendItems.flat()[2].overflowed).toBe(true);
                    for (const row of rows) {
                        expect(row.left + row.width).toBeLessThanOrEqual(
                            preparedLegend.resolvedWidth,
                        );
                    }
                }
            }
        },
    );

    test.each(['left', 'center', 'right'] as const)(
        'aligns the entire list to the %s',
        async (align) => {
            const {preparedLegend} = await prepareLegend(
                {enabled: true, layout: 'vertical', width: 600, align},
                {
                    seriesData: [
                        {
                            type: 'line',
                            name: 'Short',
                            data: [],
                            legend: {symbol: {width: 30, padding: 8}},
                        },
                        {
                            type: 'scatter',
                            name: 'Longer label',
                            data: [],
                            legend: {symbol: {width: 8}},
                        },
                    ],
                },
            );
            const rows = preparedLegend.rows;
            const listWidth = Math.max(...rows.map((row) => row.width));
            const left = {left: 0, center: (600 - listWidth) / 2, right: 600 - listWidth}[align];
            expect(rows.map((row) => row.left)).toEqual([left, left]);
            expect(rows.map((row) => row.items[0].textLeft)).toEqual([38, 38]);
            expect(rows[1].items[0].symbolLeft).toBeGreaterThan(rows[0].items[0].symbolLeft);
        },
    );

    test('retains group order and excludes disabled groups', async () => {
        const {legendItems} = await prepareLegend(
            {enabled: true, layout: 'vertical'},
            {
                seriesData: [
                    {type: 'line', name: 'First', data: [], legend: {groupId: '20'}},
                    {type: 'line', name: 'Second', data: [], legend: {groupId: '1'}},
                    {type: 'line', name: 'Same group', data: [], legend: {groupId: '20'}},
                    {type: 'line', name: 'Disabled', data: [], legend: {enabled: false}},
                ],
            },
        );
        expect(legendItems.map((line) => line.map((item) => item.id))).toEqual([['20'], ['1']]);
        expect(legendItems.flat().map((item) => item.name)).toEqual(['First', 'Second']);
    });

    test.each([0, -10, 10, 76])('paginates without empty pages at height %s', async (height) => {
        const {legendConfig, preparedLegend} = await prepareLegend(
            {enabled: true, layout: 'vertical'},
            {height},
        );
        expect(preparedLegend.height).toBeGreaterThanOrEqual(0);
        expect(legendConfig.pagination?.pages).toEqual([
            {start: 0, end: 1},
            {start: 1, end: 2},
            {start: 2, end: 3},
        ]);
        expect(preparedLegend.rows.every((row) => row.top >= 0 && row.height >= 0)).toBe(true);
    });

    test.each([0, 10])('handles width %s without negative coordinates', async (width) => {
        const {legendItems, preparedLegend} = await prepareLegend({
            enabled: true,
            layout: 'vertical',
            width,
            html: true,
        });
        expect(preparedLegend.resolvedWidth).toBe(Math.max(0, width));
        if (width <= 0) {
            expect(legendItems).toEqual([]);
            expect(preparedLegend.rows).toEqual([]);
        } else {
            expect(legendItems.flat().map((item) => item.textWidth)).toEqual([0, 0, 0]);
            expect(preparedLegend.rows.every((row) => row.left === 0)).toBe(true);
        }
    });

    test('defaults to the existing horizontal layout', async () => {
        const implicit = await prepareLegend({enabled: true, width: 600});
        const explicit = await prepareLegend({enabled: true, width: 600, layout: 'horizontal'});
        expect(implicit.preparedLegend.layout).toBe('horizontal');
        expect(implicit.preparedLegend.rows).toEqual(explicit.preparedLegend.rows);
        expect(implicit.legendItems.map((row) => row.length)).toEqual([2, 1]);
    });
});

describe('discrete legend row spacing', () => {
    test.each(['left', 'right', 'top', 'bottom'] as const)(
        'preserves default HTML pagination height and plot dimensions (%s)',
        async (position) => {
            const sideLegend = position === 'left' || position === 'right';
            const height = sideLegend ? 56 : 107;
            for (const rowGap of [undefined, 0, 7]) {
                // A 20 px HTML row fits in 36 - 14 px, but not in 28 - 14 px.
                for (let i = 0; i < 3; i++) {
                    mockMeasureLabels.mockResolvedValueOnce({maxWidth: 30, maxHeight: 20});
                }
                const {preparedLegend, legendConfig, series} = await prepareLegend(
                    {enabled: true, html: true, position, layout: 'vertical', rowGap},
                    {names: ['AAA', 'BBB', 'CCC'], height},
                );
                expect(preparedLegend.rows.map((row) => row.height)).toEqual([20, 20, 20]);
                expect(preparedLegend.height).toBe(rowGap ? 36 : 28);
                expect(legendConfig.pagination?.pages).toEqual([
                    {start: 0, end: 1},
                    {start: 1, end: 2},
                    {start: 2, end: 3},
                ]);
                const {boundsHeight} = getChartDimensions({
                    height,
                    width: chartWidth,
                    margin: chartMargin,
                    preparedLegend,
                    hasAxisRelatedSeries: prepareAxisLayoutData({series: series, registry})
                        .hasAxisRelatedSeries,
                    preparedXAxis: null,
                    preparedYAxis: null,
                    legendConfig,
                });
                expect(boundsHeight).toBe(sideLegend || rowGap ? 36 : 44);
                const bottomLegendTop = rowGap ? 61 : 69;
                expect(legendConfig.offset.top).toBe(position === 'bottom' ? bottomLegendTop : 10);
            }
        },
    );

    test('fits decimal gaps at the exact available height', async () => {
        const {preparedLegend, legendConfig} = await prepareLegend(
            {enabled: true, position: 'left', layout: 'vertical', rowGap: 0.2},
            {names: Array(6).fill('A'), height: 105},
        );
        expect(preparedLegend.height).toBe(85);
        expect(preparedLegend.rows.map((row) => row.top)).toEqual([0, 14.2, 28.4, 42.6, 56.8, 71]);
        expect(legendConfig.pagination).toBeUndefined();
    });

    test('fills complete pages when decimal gaps meet the content height exactly', async () => {
        const {legendConfig} = await prepareLegend(
            {enabled: true, position: 'left', layout: 'vertical', rowGap: 1.4},
            {names: Array(23).fill('A'), height: 202},
        );
        // Eleven 14 px rows and ten 1.4 px gaps fill the 168 px content area.
        expect(legendConfig.pagination?.pages).toEqual([
            {start: 0, end: 11},
            {start: 11, end: 22},
            {start: 22, end: 23},
        ]);
    });

    test('resolves pixel gaps and preserves the raw configuration', async () => {
        for (const rowGap of [undefined, 0, 4, '4px', '4.5px', '.5px']) {
            const legend = Object.freeze({enabled: true, layout: 'vertical' as const, rowGap});
            const {preparedLegend} = await prepareLegend(legend);
            const gap = rowGap === undefined ? 0 : Number.parseFloat(String(rowGap));
            expect(preparedLegend.resolvedRowGap).toBe(gap);
            expect(legend.rowGap).toBe(rowGap);
            expect(preparedLegend.rows.map((row) => row.top)).toEqual([0, 14 + gap, 28 + 2 * gap]);
            expect(preparedLegend.height).toBe(42 + 2 * gap);
        }
        for (const names of [[], ['AAA']]) {
            const {preparedLegend} = await prepareLegend(
                {enabled: true, layout: 'vertical', rowGap: 4},
                {names},
            );
            expect(preparedLegend.height).toBe(names.length * 14);
        }
    });

    test.each(['vertical', 'horizontal'] as const)(
        'paginates complete %s rows without gaps at page boundaries',
        async (layout) => {
            const {preparedLegend, legendConfig} = await prepareLegend(
                {
                    enabled: true,
                    position: 'left',
                    layout,
                    width: 140,
                    rowGap: 7,
                    title: {text: 'Legend', margin: 8},
                },
                {names: Array(layout === 'vertical' ? 5 : 10).fill('AAA'), height: 112},
            );
            expect(preparedLegend.titleHeight).toBe(22);
            expect(preparedLegend.height).toBe(92);
            expect(preparedLegend.rows.map((row) => row.top)).toEqual([0, 21, 42, 63, 84]);
            expect(legendConfig.pagination?.pages).toEqual([
                {start: 0, end: 3},
                {start: 3, end: 5},
            ]);
        },
    );

    test('counts gaps when deciding whether truncated multiline labels fit below the title', async () => {
        const {preparedLegend, legendConfig, legendItems} = await prepareLegend(
            {
                enabled: true,
                position: 'left',
                layout: 'vertical',
                width: 200,
                rowGap: 4,
                itemMaxRowCount: 20,
                title: {text: 'Legend', margin: 4},
            },
            {names: ['A\nB\nC\nD\nE', 'Short'], height: 72},
        );
        expect(preparedLegend.titleHeight).toBe(18);
        expect(legendConfig.pagination?.pages).toEqual([
            {start: 0, end: 1},
            {start: 1, end: 2},
        ]);
        expect(legendItems[0][0].textRows).toEqual(['A…']);
        expect(preparedLegend.rows.map((row) => row.top)).toEqual([0, 18]);
    });

    test('keeps geometry finite and pages nonempty when gaps exceed the available height', async () => {
        for (const rowGap of [4, 1000, Number.MAX_VALUE]) {
            const {preparedLegend, legendConfig} = await prepareLegend(
                {
                    enabled: true,
                    position: 'left',
                    layout: 'vertical',
                    rowGap,
                },
                {names: ['A', 'B', 'C', 'D'], height: 48},
            );
            expect(legendConfig.pagination?.pages).toEqual([
                {start: 0, end: 1},
                {start: 1, end: 2},
                {start: 2, end: 3},
                {start: 3, end: 4},
            ]);
            expect(preparedLegend.height).toBe(28);
            expect(preparedLegend.rows.every((row) => Number.isFinite(row.top))).toBe(true);
        }
        for (const height of [0, 35]) {
            const {preparedLegend, legendConfig, legendItems} = await prepareLegend(
                {
                    enabled: true,
                    position: 'left',
                    layout: 'vertical',
                    rowGap: 1000,
                    itemMaxRowCount: 3,
                },
                {height},
            );
            expect(preparedLegend.height).toBe(0);
            expect(legendItems).toEqual([]);
            expect(legendConfig.pagination).toBeUndefined();
        }
    });

    test('a gap leaves oversized rows on separate nonempty pages', async () => {
        const {preparedLegend, legendConfig} = await prepareLegend(
            {
                enabled: true,
                position: 'left',
                layout: 'vertical',
                rowGap: 4,
            },
            {
                height: 80,
                seriesData: [
                    {
                        type: 'scatter',
                        symbolType: 'square',
                        legend: {symbol: {width: 120}},
                        name: 'Tall',
                        data: [{x: 0, y: 1}],
                    },
                    {type: 'line', name: 'Short', data: []},
                ],
            },
        );
        expect(legendConfig.pagination?.pages).toEqual([
            {start: 0, end: 1},
            {start: 1, end: 2},
        ]);
        expect(preparedLegend.rows.map((row) => row.top)).toEqual([0, 124]);
        expect(preparedLegend.height).toBe(56);
    });

    test('omitted and zero gaps preserve layout and continuous legends ignore the gap', async () => {
        for (const type of ['discrete', 'continuous'] as const) {
            const legend: ChartLegend = {enabled: true, layout: 'vertical', type};
            const baseline = await prepareLegend(legend);
            const spaced = await prepareLegend({...legend, rowGap: type === 'discrete' ? 0 : 1000});
            expect(spaced.legendConfig).toEqual(baseline.legendConfig);
            expect(spaced.legendItems.map((row) => row.map((item) => item.text))).toEqual(
                baseline.legendItems.map((row) => row.map((item) => item.text)),
            );
            expect(spaced.preparedLegend.rows).toEqual(baseline.preparedLegend.rows);
        }
    });
});

test('continuous legend ignores vertical layout', async () => {
    const horizontal = await prepareLegend({enabled: true, type: 'continuous'});
    const vertical = await prepareLegend({enabled: true, type: 'continuous', layout: 'vertical'});
    expect(vertical.legendConfig).toEqual(horizontal.legendConfig);
    expect(vertical.preparedLegend.rows).toEqual([]);
});

describe.each([
    {type: 'discrete', layout: 'horizontal'},
    {type: 'discrete', layout: 'vertical'},
    {type: 'continuous', layout: 'horizontal'},
] as const)('$type legend width, layout=$layout', ({type, layout}) => {
    test.each([
        {width: '0px', pixels: 0, containerWidth: 1000},
        {width: '.5px', pixels: 0.5, containerWidth: 1000},
        {width: '25px', pixels: 25, containerWidth: 1000},
        {width: '230.5px', pixels: 230.5, containerWidth: 1000},
        {width: '2000px', pixels: 2000, containerWidth: 1000},
        {width: '230px', pixels: 230, containerWidth: 40},
        {width: '230px', pixels: 230, containerWidth: 20},
        {width: '230px', pixels: 230, containerWidth: 0},
    ] as const)(
        'treats pixel strings like numeric widths (%j)',
        async ({width, pixels, containerWidth}) => {
            const legend = Object.freeze({
                enabled: true,
                type,
                layout,
                position: 'left' as const,
                width,
                html: true,
            });
            const result = await prepareLegend(legend, {width: containerWidth});
            const numericResult = await prepareLegend(
                {...legend, width: pixels},
                {width: containerWidth},
            );

            expect(result.preparedLegend.resolvedWidth).toBe(
                numericResult.preparedLegend.resolvedWidth,
            );
            expect(result.legendConfig).toEqual(numericResult.legendConfig);
            expect(result.legendItems.map((row) => row.map(({textWidth}) => textWidth))).toEqual(
                numericResult.legendItems.map((row) => row.map(({textWidth}) => textWidth)),
            );
            expect(legend.width).toBe(width);
        },
    );

    test.each([
        {width: '.5%', containerWidth: 1000, pixels: 4.8},
        {width: '12.5%', containerWidth: 1000, pixels: 120},
        {width: '0%', containerWidth: 1000, pixels: 0},
        {width: '100%', containerWidth: 1000, pixels: 960},
        {width: '150%', containerWidth: 1000, pixels: 960},
        {width: '25%', containerWidth: 50, pixels: 2.5},
        {width: '25%', containerWidth: 40, pixels: 0},
        {width: '25%', containerWidth: 20, pixels: 0},
        {width: '25%', containerWidth: 0, pixels: 0},
        {
            width: `${'9'.repeat(308)}%` as ChartLegend['width'],
            containerWidth: 1000,
            pixels: 960,
        },
    ] as const)(
        'resolves percentages to the equivalent pixel layout without changing config (%j)',
        async ({width, containerWidth, pixels}) => {
            for (const position of ['left', 'right', 'top', 'bottom'] as const) {
                const legend = Object.freeze({enabled: true, type, layout, position, width});
                const {preparedLegend, legendConfig} = await prepareLegend(legend, {
                    width: containerWidth,
                });
                const numericResult = await prepareLegend(
                    {...legend, width: pixels},
                    {width: containerWidth},
                );
                const sideDiscrete =
                    type === 'discrete' && (position === 'left' || position === 'right');
                const availableWidth = Math.max(0, containerWidth - 40);
                const expectedWidth = sideDiscrete
                    ? Math.min(pixels, Math.max(0, availableWidth - 15))
                    : pixels;
                expect(preparedLegend.resolvedWidth).toBe(expectedWidth);
                expect(legendConfig.width).toBe(expectedWidth);
                expect(legendConfig).toEqual(numericResult.legendConfig);
                expect(legend.width).toBe(width);
            }
        },
    );

    test.each([-10, NaN, Infinity, -Infinity, '25.%', '25px\n', true, {}, null])(
        'falls back to automatic sizing for invalid input (%p)',
        async (width) => {
            for (const position of ['left', 'bottom'] as const) {
                const {legendConfig, preparedLegend} = await prepareLegend({
                    enabled: true,
                    type,
                    layout,
                    position,
                    width: width as ChartLegend['width'],
                });
                const availableWidth = chartWidth - chartMargin.left - chartMargin.right;
                const discreteWidth =
                    position === 'left' ? (availableWidth - 15) / 2 : availableWidth;
                const expectedWidth = type === 'continuous' ? 200 : discreteWidth;
                expect(preparedLegend.resolvedWidth).toBe(expectedWidth);
                expect(legendConfig.width).toBe(expectedWidth);
                expect(legendConfig.maxWidth).toBe(
                    type === 'continuous' && position === 'left' ? expectedWidth : discreteWidth,
                );
            }
        },
    );
});

describe.each(['left', 'right'] as const)('continuous side legend, position=%s', (position) => {
    test.each([
        {width: undefined, containerWidth: 800, pixels: 200},
        {width: '35%', containerWidth: 800, pixels: 266},
        {width: 0, containerWidth: 800, pixels: 0},
        {width: 2000, containerWidth: 800, pixels: 2000},
        {width: '150%', containerWidth: 800, pixels: 760},
        {width: '35%', containerWidth: 0, pixels: 0},
        {width: '35%', containerWidth: 20, pixels: 0},
    ])(
        'does not add alignment space around the gradient (%j)',
        async ({width, containerWidth, pixels}) => {
            const {legendConfig} = await prepareLegend(
                {enabled: true, type: 'continuous', position, width},
                {width: containerWidth},
            );
            expect(legendConfig.width).toBe(pixels);
            expect(legendConfig.maxWidth).toBe(pixels);
            expect(legendConfig.offset.left).toBe(
                position === 'left'
                    ? chartMargin.left
                    : containerWidth - chartMargin.right - pixels,
            );
        },
    );
});

describe('multiline legend labels', () => {
    test('reflows percentage widths on resize like equivalent pixel widths', async () => {
        const legend = Object.freeze({
            enabled: true,
            position: 'left' as const,
            width: '25%',
            itemMaxRowCount: 3,
        });
        for (const containerWidth of [1000, 560, 40, 20, 0]) {
            const pixels = Math.max(0, containerWidth - chartMargin.left - chartMargin.right) / 4;
            const result = await prepareLegend(legend, {width: containerWidth, height: 112});
            const numericResult = await prepareLegend(
                {...legend, width: pixels},
                {width: containerWidth, height: 112},
            );
            expect(result.legendConfig).toEqual(numericResult.legendConfig);
            const layout = (items: typeof result.legendItems) =>
                items.map((row) =>
                    row.map(({textRows, textWidth, height}) => ({textRows, textWidth, height})),
                );
            expect(layout(result.legendItems)).toEqual(layout(numericResult.legendItems));
            expect(legend.width).toBe('25%');
        }
    });

    test.each(['left', 'bottom'] as const)(
        'prepares rows and dimensions for %s',
        async (position) => {
            const config = Object.freeze({enabled: true, position, width: 130, itemMaxRowCount: 3});
            const {legendItems, preparedLegend, series} = await prepareLegend(config);
            expect(legendItems.flat().map((item) => item.textRows?.length)).toEqual([2, 2, 3]);
            for (const item of legendItems.flat()) {
                expect(item.height).toBe((item.textRows?.length ?? 1) * preparedLegend.lineHeight);
                expect(item.textWidth).toBeLessThanOrEqual(115);
                expect(item.text).toBe(item.name);
            }
            expect(legendItems.flat()[2].textRows?.[2].endsWith('…')).toBe(true);
            expect(series[2].name).toBe('C'.repeat(100));
        },
    );

    test('default and explicit one row have identical layout', async () => {
        const config = {enabled: true, width: 130};
        const implicit = await prepareLegend(config);
        const explicit = await prepareLegend({...config, itemMaxRowCount: 1});
        const dimensions = (items: typeof explicit.legendItems) =>
            items.map((row) =>
                row.map(({height, text, textWidth, textRows}) => ({
                    height,
                    text,
                    textWidth,
                    textRows,
                })),
            );
        expect(dimensions(explicit.legendItems)).toEqual(dimensions(implicit.legendItems));
        expect(explicit.legendConfig).toEqual(implicit.legendConfig);
    });

    test('keeps items whole on pages and caps an item taller than a page', async () => {
        const {legendItems, legendConfig, preparedLegend} = await prepareLegend(
            {
                enabled: true,
                position: 'left',
                width: 130,
                itemMaxRowCount: 20,
                title: {text: 'Legend', margin: 8},
            },
            {height: 112},
        );
        expect(legendConfig.pagination?.pages).toEqual([
            {start: 0, end: 2},
            {start: 2, end: 3},
        ]);
        expect(preparedLegend.height).toBe(92);
        for (const item of legendItems.slice(0, 2).flat()) {
            expect(item.textRows?.length).toBe(2);
            expect(item.height).toBe(2 * preparedLegend.lineHeight);
            expect(item.textRows?.join('')).toBe(item.name);
        }
        expect(legendItems[2][0].textRows?.length).toBe(4);
        expect(legendItems[2][0].textRows?.[3].endsWith('…')).toBe(true);
        for (const page of legendConfig.pagination?.pages ?? []) {
            const height = legendItems
                .slice(page.start, page.end)
                .reduce((sum, row) => sum + Math.max(...row.map((item) => item.height)), 0);
            expect(height).toBeLessThanOrEqual(
                preparedLegend.height -
                    preparedLegend.title.height -
                    preparedLegend.title.margin -
                    preparedLegend.lineHeight,
            );
        }
    });

    test('uses the available label width when pagination removes text rows', async () => {
        const {legendItems, legendConfig} = await prepareLegend(
            {enabled: true, position: 'left', layout: 'vertical', width: 130, itemMaxRowCount: 5},
            {height: 62, names: ['W\nI\nJ', 'B']},
        );

        expect(legendConfig.pagination?.pages).toHaveLength(2);
        expect(legendItems[0][0].textRows).toEqual(['W', 'I…']);
    });

    test('does not reserve pagination space when truncated text fits on one page', async () => {
        const {legendItems, legendConfig, preparedLegend} = await prepareLegend(
            {enabled: true, position: 'left', width: 130, itemMaxRowCount: 20},
            {height: 76, names: ['A\nB\nC\nD\nE']},
        );

        expect(legendConfig.pagination).toBeUndefined();
        expect(legendItems[0][0].textRows).toEqual(['A', 'B', 'C', 'D…']);
        expect(preparedLegend.height).toBe(56);
    });

    test('keeps the title when a single truncated item fits below it', async () => {
        const {legendItems, legendConfig, preparedLegend} = await prepareLegend(
            {
                enabled: true,
                position: 'left',
                width: 130,
                itemMaxRowCount: 20,
                title: {text: 'Legend'},
            },
            {height: 52, names: ['A\nB\nC\nD\nE']},
        );

        expect(preparedLegend.title.enable).toBe(true);
        expect(legendConfig.pagination).toBeUndefined();
        expect(legendItems[0][0].textRows).toEqual(['A…']);
    });

    test.each([
        {width: 0, expected: 0},
        {width: 10, expected: 10},
        {width: 2000, expected: 960},
    ])('keeps multiline widths bounded (%j)', async ({width, expected}) => {
        const {legendItems, legendConfig} = await prepareLegend({
            enabled: true,
            width,
            itemMaxRowCount: 3,
        });
        expect(legendConfig.width).toBe(expected);
        for (const item of legendItems.flat()) {
            expect(item.textWidth).toBeGreaterThanOrEqual(0);
            expect(item.textWidth).toBeLessThanOrEqual(
                Math.max(0, legendConfig.width - item.symbol.bboxWidth - item.symbol.padding),
            );
        }
    });

    test.each([
        {height: 0, title: undefined},
        {height: 35, title: undefined},
        {height: 35, title: {text: 'Title', margin: 50}},
    ])('does not produce negative heights or empty pages (%j)', async ({height, title}) => {
        const {legendItems, legendConfig, preparedLegend} = await prepareLegend(
            {enabled: true, position: 'left', width: 130, itemMaxRowCount: 3, title},
            {height},
        );
        expect(legendItems).toEqual([]);
        expect(legendConfig.height).toBe(0);
        expect(preparedLegend.title.enable).toBe(false);
        expect(legendConfig.pagination).toBeUndefined();
    });
});

test('automatic width fits the visible SVG lines after pagination reduces the row limit', async () => {
    mockMeasureText.mockClear();
    const {preparedLegend, legendItems, legendConfig} = await prepareLegend(
        {
            enabled: true,
            position: 'left',
            width: 'auto',
            layout: 'vertical',
            maxWidth: 230,
            itemMaxRowCount: 5,
        },
        {height: 48, names: ['A\nXXXXXXXXXXXXXXXXXXXX\nB\nC', 'D']},
    );
    expect(legendItems[0][0].textRows).toEqual(['A…']);
    expect(legendItems[0][0].textWidth).toBe(20);
    // The two arrows and page counter are wider than either visible label.
    expect(legendConfig.width).toBe(50);
    expect(preparedLegend.rows[0].width).toBeLessThan(50);
    expect(mockMeasureText.mock.calls.filter(([text]) => text === 'A')).toHaveLength(1);
    expect(mockMeasureText.mock.calls.filter(([text]) => text === 'A…')).toHaveLength(1);
});

test('a tall marker hides the multiline title only when a row and navigation cannot fit', async () => {
    const {preparedLegend} = await prepareLegend(
        {enabled: true, position: 'left', itemMaxRowCount: 5, title: {text: 'Legend'}},
        {
            height: 100,
            seriesData: [
                {
                    type: 'pie',
                    legend: {symbol: {width: 60}},
                    data: [
                        {name: 'A\nB\nC\nD\nE', value: 1},
                        {name: 'Short', value: 1},
                    ],
                },
            ],
        },
    );
    expect(preparedLegend.title.enable).toBe(false);
    expect(preparedLegend.titleHeight).toBe(0);
});

describe('legend tooltip truncation', () => {
    test('distinguishes wrapped text from lost text without changing the configured label', async () => {
        const names = ['Same prefix actual', 'Same prefix forecast revised', 'Fits', 'Ends in …'];
        const {legendItems} = await prepareLegend(
            {enabled: true, layout: 'vertical', width: 135, itemMaxRowCount: 2},
            {names},
        );
        const items = legendItems.flat();
        expect(items.map((item) => item.name)).toEqual(names);
        expect(items.map((item) => item.textTruncated)).toEqual([false, true, false, false]);
        const narrow = await prepareLegend(
            {enabled: true, layout: 'vertical', width: 10, itemMaxRowCount: 2},
            {names},
        );
        expect(narrow.legendItems.flat().every((item) => item.textTruncated)).toBe(true);
    });
});
