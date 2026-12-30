/** @jest-environment jsdom */ // eslint-disable-line jsdoc/check-tag-names

import {act, renderHook, waitFor} from '@testing-library/react';
import {dispatch} from 'd3-dispatch';

import {DAY} from '~core/constants';
import {EventType} from '~core/utils';

import * as shapes from '../../../hooks/useShapes';
import * as zoom from '../../../hooks/useZoom';
import type {PreparedAreaData} from '../../../plugins/area/types';
import type {PreparedBarXData} from '../../../plugins/bar-x/types';
import type {PreparedBarYData} from '../../../plugins/bar-y/types';
import type {ChartData} from '../../../types';
import * as gradientReference from '../prepareGradientReference';
import {useChartInnerProps} from '../useChartInnerProps';
import {useChartInnerState} from '../useChartInnerState';

describe('legend and domain updates', () => {
    beforeEach(() => {
        jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
            measureText: (text: string) => ({
                width: text.length * 6,
                fontBoundingBoxAscent: 10,
                fontBoundingBoxDescent: 2,
                actualBoundingBoxLeft: 0,
                actualBoundingBoxRight: text.length * 6,
            }),
        } as CanvasRenderingContext2D);
    });
    afterEach(() => jest.restoreAllMocks());

    function getProps(data: ChartData): Parameters<typeof useChartInnerProps>[0] {
        return {
            data,
            width: 600,
            height: 400,
            clipPathId: 'test',
            dispatcher: dispatch(),
            htmlLayout: null,
            plotNode: null,
            updateRangeSliderState: jest.fn(),
            updateZoomState: jest.fn(),
            zoomState: {},
        };
    }

    test.each([true, false])(
        'legend interaction overrides later visibility changes (explicit IDs: %s)',
        async (explicitIds) => {
            function makeData(visible: boolean): ChartData {
                return {
                    legend: {enabled: true},
                    series: {
                        data: ['A', 'B'].map((name) => ({
                            type: 'bar-x',
                            name,
                            visible,
                            legend: explicitIds ? {groupId: name} : undefined,
                            data: [{x: 1, y: 40}],
                        })),
                    },
                };
            }
            const props = getProps(makeData(true));
            const {result, rerender} = renderHook(useChartInnerProps, {initialProps: props});
            await waitFor(() => expect(result.current.shapesReady).toBe(true));

            async function update(visible: boolean) {
                const previous = result.current.allPreparedSeries;
                rerender({...props, data: makeData(visible)});
                await waitFor(() => expect(result.current.allPreparedSeries).not.toBe(previous));
            }

            await update(false);
            expect(result.current.preparedSeries.map((series) => series.visible)).toEqual([
                false,
                false,
            ]);
            const id = result.current.preparedSeries[0].legend.groupId;
            act(() => result.current.handleLegendItemClick({id, name: 'A', metaKey: true}));
            await waitFor(() => expect(result.current.activeLegendItems).toEqual([id]));
            await update(true);
            await update(false);
            expect(result.current.preparedSeries.map((series) => series.visible)).toEqual([
                true,
                false,
            ]);
        },
    );

    test.each(['global', 'series'] as const)(
        'restores selection after disabling the %s legend and updating data',
        async (scope) => {
            function makeData(enabled: boolean, value: number): ChartData {
                return {
                    legend: {enabled: scope === 'global' ? enabled : true},
                    series: {
                        data: ['A', 'B'].map((name) => ({
                            type: 'bar-x',
                            name,
                            legend: {
                                groupId: scope === 'global' ? name : undefined,
                                enabled: scope === 'series' && name === 'A' ? enabled : undefined,
                            },
                            data: [{x: 1, y: value}],
                        })),
                    },
                };
            }
            const props = getProps(makeData(true, 40));
            const {result, rerender} = renderHook(useChartInnerProps, {initialProps: props});
            await waitFor(() => expect(result.current.shapesReady).toBe(true));
            const id = result.current.preparedSeries[0].legend.groupId;
            act(() => result.current.handleLegendItemClick({id, name: 'A', metaKey: true}));
            await waitFor(() => expect(result.current.preparedSeries[0].visible).toBe(false));

            async function update(enabled: boolean, value: number) {
                const previous = result.current.allPreparedSeries;
                rerender({...props, data: makeData(enabled, value)});
                await waitFor(() => expect(result.current.allPreparedSeries).not.toBe(previous));
            }

            await update(false, 40);
            expect(result.current.preparedSeries.map((series) => series.visible)).toEqual([
                true,
                true,
            ]);
            await update(false, 50);
            if (scope === 'series') {
                const bId = result.current.preparedSeries[1].legend.groupId;
                act(() =>
                    result.current.handleLegendItemClick({id: bId, name: 'B', metaKey: true}),
                );
                await waitFor(() => expect(result.current.activeLegendItems).toEqual([]));
            }
            await update(true, 50);
            expect(result.current.preparedSeries.map((series) => series.visible)).toEqual([
                false,
                scope === 'global',
            ]);
        },
    );

    test.each([
        {type: 'bar-x', previousId: 'old', nextId: 'new'},
        {type: 'pie', previousId: 'old', nextId: 'new'},
        {type: 'funnel', previousId: 'old', nextId: 'new'},
        {type: 'bar-x', previousId: 'old', nextId: undefined},
        {type: 'bar-x', previousId: undefined, nextId: 'new'},
    ] as const)(
        '$type legend ID change from $previousId to $nextId creates a new visible item',
        async ({type, previousId, nextId}) => {
            function makeData(groupId: string | undefined): ChartData {
                const item = {name: 'Same', legend: {groupId}};
                return {
                    legend: {enabled: true},
                    series: {
                        data:
                            type === 'bar-x'
                                ? [{type, ...item, data: [{x: 1, y: 40}]}]
                                : [{type, data: [{...item, value: 40}]}],
                    },
                };
            }
            const props = getProps(makeData(previousId));
            const {result, rerender} = renderHook(useChartInnerProps, {initialProps: props});
            await waitFor(() => expect(result.current.shapesReady).toBe(true));
            const id = result.current.preparedSeries[0].legend.groupId;
            act(() => result.current.handleLegendItemClick({id, name: 'Same', metaKey: true}));
            await waitFor(() => expect(result.current.activeLegendItems).toEqual([]));

            const previous = result.current.allPreparedSeries;
            rerender({...props, data: makeData(nextId)});
            await waitFor(() => expect(result.current.allPreparedSeries).not.toBe(previous));
            expect(result.current.activeLegendItems).toEqual([
                result.current.preparedSeries[0].legend.groupId,
            ]);
            expect(result.current.preparedSeries.map((series) => series.visible)).toEqual([true]);
        },
    );

    test('removes stale IDs, preserves surviving selection and uses visibility for new items', async () => {
        const a = {
            type: 'bar-x' as const,
            name: 'A',
            legend: {groupId: 'a'},
            data: [{x: 1, y: 40}],
        };
        const b = {...a, name: 'B', legend: {groupId: 'b'}};
        const c = {...a, name: 'C', legend: {groupId: 'c'}};
        const props = getProps({legend: {enabled: true}, series: {data: [a, b, c]}});
        const {result, rerender} = renderHook(useChartInnerProps, {initialProps: props});
        await waitFor(() => expect(result.current.shapesReady).toBe(true));
        act(() => result.current.handleLegendItemClick({id: 'b', name: 'B', metaKey: true}));
        await waitFor(() => expect(result.current.activeLegendItems).toEqual(['a', 'c']));

        const previous = result.current.allPreparedSeries;
        rerender({
            ...props,
            data: {
                legend: {enabled: true},
                series: {
                    data: [
                        {...c, name: 'Renamed C'},
                        b,
                        {...a, name: 'D', legend: {groupId: 'd'}},
                        {...a, name: 'E', legend: {groupId: 'e'}, visible: false},
                    ],
                },
            },
        });
        await waitFor(() => expect(result.current.allPreparedSeries).not.toBe(previous));
        expect(result.current.activeLegendItems).toEqual(['c', 'd']);
        expect(result.current.preparedSeries.map((series) => series.visible)).toEqual([
            true,
            false,
            true,
            false,
        ]);
    });

    test('a completely new dataset is visible after hiding every previous legend item', async () => {
        const a = {
            type: 'bar-x' as const,
            name: 'A',
            legend: {groupId: 'a'},
            data: [{x: 1, y: 40}],
        };
        const props = getProps({legend: {enabled: true}, series: {data: [a]}});
        const {result, rerender} = renderHook(useChartInnerProps, {initialProps: props});
        await waitFor(() => expect(result.current.shapesReady).toBe(true));
        act(() => result.current.handleLegendItemClick({id: 'a', name: 'A', metaKey: true}));
        await waitFor(() => expect(result.current.activeLegendItems).toEqual([]));

        const previous = result.current.allPreparedSeries;
        rerender({
            ...props,
            data: {
                legend: {enabled: true},
                series: {
                    data: [
                        {...a, name: 'B', legend: {groupId: 'b'}},
                        {...a, name: 'C', legend: {groupId: 'c'}},
                    ],
                },
            },
        });
        await waitFor(() => expect(result.current.allPreparedSeries).not.toBe(previous));
        expect(result.current.activeLegendItems).toEqual(['b', 'c']);
        expect(result.current.preparedSeries.map((series) => series.visible)).toEqual([true, true]);
    });

    test.each([0, 1])(
        'reserves stable IDs when duplicate names reorder (hidden index %i)',
        async (hiddenIndex) => {
            const generated = {type: 'bar-x' as const, name: 'Same', data: [{x: 1, y: 40}]};
            const explicit = {...generated, legend: {groupId: 'stable'}};
            const props = getProps({
                legend: {enabled: true},
                series: {data: [generated, explicit]},
            });
            const {result, rerender} = renderHook(useChartInnerProps, {initialProps: props});
            await waitFor(() => expect(result.current.shapesReady).toBe(true));
            const id = result.current.preparedSeries[hiddenIndex].legend.groupId;
            act(() => result.current.handleLegendItemClick({id, name: 'Same', metaKey: true}));
            await waitFor(() =>
                expect(result.current.preparedSeries[hiddenIndex].visible).toBe(false),
            );
            const previous = result.current.allPreparedSeries;
            rerender({
                ...props,
                data: {legend: {enabled: true}, series: {data: [explicit, generated]}},
            });
            await waitFor(() => expect(result.current.allPreparedSeries).not.toBe(previous));
            expect(result.current.preparedSeries.map((series) => series.visible)).toEqual(
                hiddenIndex === 0 ? [true, false] : [false, true],
            );
        },
    );

    test('keeps a hidden waterfall subtotal when a total with the same name is renamed', async () => {
        function makeData(totalName: string): ChartData {
            return {
                legend: {enabled: true},
                series: {
                    data: [
                        {
                            type: 'waterfall',
                            name: 'Cash',
                            legend: {itemText: {totals: totalName}},
                            subtotal: {legend: {itemText: 'Checkpoint'}},
                            data: [
                                {x: 0, y: 10},
                                {x: 1, role: 'subtotal'},
                                {x: 2, role: 'total'},
                            ],
                        },
                    ],
                },
            };
        }

        const props = getProps(makeData('Subtotal'));
        const {result, rerender} = renderHook(useChartInnerProps, {initialProps: props});
        await waitFor(() => expect(result.current.shapesReady).toBe(true));
        const subtotal = result.current.legendItems?.flat().find(({name}) => name === 'Checkpoint');
        if (!subtotal) throw new Error('Expected the subtotal legend item');
        act(() =>
            result.current.handleLegendItemClick({
                id: subtotal.id,
                name: 'Checkpoint',
                metaKey: true,
            }),
        );

        const visibleGroups = () =>
            result.current.preparedSeries
                .filter(({visible}) => visible)
                .map(({legend}) => legend.itemText);
        await waitFor(() => expect(visibleGroups()).not.toContain('Checkpoint'));

        const previous = result.current.allPreparedSeries;
        rerender({...props, data: makeData('Closing')});
        await waitFor(() => expect(result.current.allPreparedSeries).not.toBe(previous));
        expect(visibleGroups()).toContain('Closing');
        expect(visibleGroups()).not.toContain('Checkpoint');
    });

    test('a new series without a legend item preserves restore-all clicks', async () => {
        const a = {
            type: 'bar-x' as const,
            name: 'A',
            legend: {groupId: 'a'},
            data: [{x: 1, y: 40}],
        };
        const b = {...a, name: 'B', legend: {groupId: 'b'}};
        const c = {...a, name: 'C', legend: {enabled: false}};
        const props = getProps({legend: {enabled: true}, series: {data: [a, b]}});
        const {result, rerender} = renderHook(useChartInnerProps, {initialProps: props});
        await waitFor(() => expect(result.current.shapesReady).toBe(true));
        act(() => result.current.handleLegendItemClick({id: 'b', name: 'B', metaKey: false}));
        await waitFor(() => expect(result.current.activeLegendItems).toEqual(['b']));
        const previous = result.current.allPreparedSeries;
        rerender({...props, data: {legend: {enabled: true}, series: {data: [a, b, c]}}});
        await waitFor(() => expect(result.current.allPreparedSeries).not.toBe(previous));
        expect(result.current.activeLegendItems).toEqual(['b']);
        act(() => result.current.handleLegendItemClick({id: 'b', name: 'B', metaKey: false}));
        await waitFor(() =>
            expect(result.current.preparedSeries.map((series) => series.visible)).toEqual([
                true,
                true,
                true,
            ]),
        );
    });

    test('reconciling generated IDs prepares shapes once per config update', async () => {
        const prepareShapes = jest.spyOn(shapes, 'getShapes');
        const props = getProps({
            series: {
                data: ['A', 'B'].map((name) => ({type: 'bar-x', name, data: [{x: 1, y: 40}]})),
            },
        });
        const {result, rerender} = renderHook(useChartInnerProps, {initialProps: props});
        await waitFor(() => expect(result.current.shapesReady).toBe(true));
        const id = result.current.preparedSeries[0].legend.groupId;
        act(() => result.current.handleLegendItemClick({id, name: 'A', metaKey: true}));
        await waitFor(() => expect(result.current.preparedSeries[0].visible).toBe(false));
        prepareShapes.mockClear();
        const previous = result.current.allPreparedSeries;
        rerender({...props, data: {...props.data, legend: {enabled: true, position: 'top'}}});
        await waitFor(() => expect(result.current.allPreparedSeries).not.toBe(previous));
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, 0));
        });
        expect(prepareShapes).toHaveBeenCalledTimes(1);
        expect(result.current.preparedSeries.map((series) => series.visible)).toEqual([
            false,
            true,
        ]);
    });

    test.each(['bar-x', 'bar-y'] as const)(
        'duplicate %s segments fit inside the automatic domain',
        async (type) => {
            const props = getProps({
                series: {
                    data: [
                        {
                            type,
                            name: 'Bars',
                            stacking: 'normal',
                            data: [-100, -75].map((value) =>
                                type === 'bar-y' ? {x: value, y: 1} : {x: 1, y: value},
                            ),
                        },
                    ],
                },
            });
            const {result} = renderHook(useChartInnerProps, {initialProps: props});
            await waitFor(() => expect(result.current.shapesReady).toBe(true));
            const bars = result.current.shapesBySeriesType.get(type) as readonly (
                | PreparedBarXData
                | PreparedBarYData
            )[];
            expect(bars).toHaveLength(2);
            for (const shape of bars) {
                expect(shape.x).toBeGreaterThanOrEqual(0);
                expect(shape.x + shape.width).toBeLessThanOrEqual(result.current.boundsWidth);
                expect(shape.y).toBeGreaterThanOrEqual(0);
                expect(shape.y + shape.height).toBeLessThanOrEqual(result.current.boundsHeight);
            }
        },
    );

    test('area domain excludes discarded duplicate points', async () => {
        const props = getProps({
            series: {
                data: [
                    {
                        type: 'area',
                        name: 'Area',
                        data: [
                            {x: 1, y: -100},
                            {x: 1, y: -75},
                        ],
                    },
                ],
            },
        });
        const {result} = renderHook(useChartInnerProps, {initialProps: props});
        await waitFor(() => expect(result.current.shapesReady).toBe(true));
        expect(
            Math.min(...(result.current.yScale?.[0]?.domain() ?? []).map(Number)),
        ).toBeGreaterThan(-100);
        const area = result.current.shapesBySeriesType.get('area')?.[0] as PreparedAreaData;
        expect(area.points.map((point) => point.data.y)).toEqual([-75]);
    });

    test('only visible series can permit a zoom with no interior samples', async () => {
        const useZoom = jest.spyOn(zoom, 'useZoom').mockImplementation(() => {});
        const props = getProps({
            legend: {enabled: true},
            series: {
                data: [
                    {
                        type: 'scatter',
                        name: 'Samples',
                        data: [
                            {x: 0, y: 20},
                            {x: 20, y: 80},
                        ],
                    },
                    {
                        type: 'line',
                        name: 'Line',
                        visible: false,
                        data: [
                            {x: 0, y: 20},
                            {x: 20, y: 80},
                        ],
                    },
                ],
            },
        });
        const {result} = renderHook(useChartInnerProps, {initialProps: props});
        await waitFor(() => expect(result.current.shapesReady).toBe(true));
        const nextZoomState = {x: [2, 4] as [number, number]};
        act(() => useZoom.mock.lastCall?.[0].onUpdate(nextZoomState));
        expect(props.updateZoomState).not.toHaveBeenCalled();

        const line = result.current.preparedSeries.find((series) => series.type === 'line');
        if (!line) throw new Error('Line series is unavailable');
        act(() =>
            result.current.handleLegendItemClick({
                id: line.legend.groupId,
                name: line.name,
                metaKey: true,
            }),
        );
        await waitFor(() =>
            expect(
                result.current.preparedSeries.find((series) => series.type === 'line')?.visible,
            ).toBe(true),
        );
        act(() => useZoom.mock.lastCall?.[0].onUpdate(nextZoomState));
        expect(props.updateZoomState).toHaveBeenCalledWith(nextZoomState);
    });

    test.each(['linear', 'datetime'] as const)(
        'uses the visible line values for %s axis domains throughout an X zoom',
        async (type) => {
            const props = getProps({
                chart: {zoom: {enabled: true, type: 'x'}},
                legend: {enabled: false},
                xAxis: {type, padding: {max: 0}},
                yAxis: [{startOnTick: false, endOnTick: false, padding: {min: 0, max: 0}}],
                series: {
                    data: [
                        {
                            type: 'line',
                            name: 'Price',
                            data: [
                                {x: 0, y: 20},
                                {x: 10, y: 80},
                            ],
                        },
                        {type: 'scatter', name: 'Reference', data: [{x: 3, y: 50}]},
                    ],
                },
            });
            const {result, rerender} = renderHook(useChartInnerProps, {
                initialProps: {...props, zoomState: {x: [2, 4] as [number, number]}},
            });
            await waitFor(() => expect(result.current.shapesReady).toBe(true));
            expect(result.current.preparedSeries[0].data).toEqual([]);
            expect(result.current.xScale?.domain().map(Number)).toEqual([2, 4]);
            const yDomain = result.current.yScale?.[0]?.domain().map(Number) ?? [];
            expect(yDomain).toEqual([32, 50]);
            for (const range of [
                [type === 'datetime' ? 0 : -1, 4],
                [2, 10],
            ] as [number, number][]) {
                const previousShapes = result.current.shapesBySeriesType;
                rerender({...props, zoomState: {x: range}});
                await waitFor(() =>
                    expect(result.current.shapesBySeriesType).not.toBe(previousShapes),
                );
                expect(result.current.yScale?.[0]?.domain().map(Number)).toEqual(
                    range[1] === 10 ? [type === 'datetime' ? 38 : 32, 80] : [20, 50],
                );
            }
        },
    );

    test('clears unavailable Y zoom and keeps the selected X range', async () => {
        const props = getProps({
            chart: {zoom: {enabled: true, type: 'y'}},
            xAxis: {rangeSlider: {enabled: true}},
            series: {
                data: [
                    {
                        type: 'line',
                        name: 'Line',
                        data: [
                            {x: 0, y: 1},
                            {x: 1, y: 5},
                            {x: 2, y: 9},
                        ],
                    },
                ],
            },
        });
        props.dispatcher = dispatch(EventType.HOVER_SHAPE);
        const {result, rerender} = renderHook(
            (data: ChartData) => {
                const state = useChartInnerState({dispatcher: props.dispatcher});
                return {...state, ...useChartInnerProps({...props, ...state, data})};
            },
            {initialProps: props.data},
        );
        const range = {min: 1, max: 2};
        act(() => result.current.updateRangeSliderState(range));
        act(() => result.current.updateZoomState({y: [[3, 6]]}));
        await waitFor(() => expect(result.current.preparedSeries[0]?.data).toHaveLength(1));
        rerender({...props.data, chart: {}});
        await waitFor(() => expect(result.current.preparedSeries[0]?.data).toHaveLength(2));
        expect(result.current.zoomState).toEqual({});
        expect(result.current.rangeSliderState).toEqual(range);
    });

    test.each(['zoom', 'slider'] as const)(
        'uses the rendered datetime X extent for Y bounds during %s updates',
        async (mode) => {
            const props = getProps({
                chart: {zoom: {enabled: true, type: 'x'}},
                legend: {enabled: false},
                xAxis: {
                    type: 'datetime',
                    rangeSlider: {enabled: mode === 'slider'},
                    padding: {min: 0, max: 0},
                },
                yAxis: [{padding: {min: 0, max: 0}}],
                series: {
                    data: [
                        {
                            type: 'line',
                            name: 'Temperature',
                            data: [-34, -29, -31, -22, -25].map((y, day) => ({
                                x: day * DAY,
                                y,
                            })),
                        },
                    ],
                },
            });
            props.dispatcher = dispatch(EventType.HOVER_SHAPE);
            const {result} = renderHook(() => {
                const state = useChartInnerState({dispatcher: props.dispatcher});
                return {...state, ...useChartInnerProps({...props, ...state})};
            });
            await waitFor(() => expect(result.current.shapesReady).toBe(true));
            const previousShapes = result.current.shapesBySeriesType;
            act(() => {
                if (mode === 'slider') {
                    result.current.updateRangeSliderState({min: DAY / 2, max: 3.5 * DAY});
                } else {
                    result.current.updateZoomState({x: [DAY / 2, 3.5 * DAY]});
                }
            });
            await waitFor(() => expect(result.current.shapesBySeriesType).not.toBe(previousShapes));
            expect(result.current.xScale?.domain().map(Number)).toEqual([DAY, 3 * DAY]);
            expect(result.current.yScale?.[0]?.domain()).toEqual([-31, -22]);
        },
    );

    test('x domain is not limited by a range slider that the next data turns off before it is prepared', async () => {
        const series: ChartData['series'] = {
            data: [
                {
                    type: 'bar-x',
                    name: 'Bars',
                    data: Array.from({length: 10}, (_, i) => ({x: i * DAY, y: i + 1})),
                },
            ],
        };
        const sliderData: ChartData = {
            series,
            xAxis: {type: 'datetime', rangeSlider: {enabled: true}},
        };
        const plainData: ChartData = {series, xAxis: {type: 'datetime'}};
        const dispatcher = dispatch();
        const {result, rerender} = renderHook(
            ({data}: {data: ChartData}) => {
                const {rangeSliderState, updateRangeSliderState, updateZoomState, zoomState} =
                    useChartInnerState({dispatcher});
                return {
                    updateRangeSliderState,
                    ...useChartInnerProps({
                        ...getProps(data),
                        dispatcher,
                        rangeSliderState,
                        updateRangeSliderState,
                        updateZoomState,
                        zoomState,
                    }),
                };
            },
            {initialProps: {data: sliderData}},
        );
        const getXDomain = () => (result.current.xScale?.domain() ?? []).map(Number);
        // The slider state is set before the chart commits the data it belongs to.
        act(() => result.current.updateRangeSliderState({min: 8 * DAY, max: 9 * DAY}));

        rerender({data: plainData});
        await waitFor(() => expect(result.current.xAxis?.rangeSlider.enabled).toBe(false));
        expect(getXDomain()[0]).toBeLessThanOrEqual(0);
        expect(getXDomain()[1]).toBeGreaterThanOrEqual(9 * DAY);
    });

    test.each(['bar-x', 'pie', 'funnel'] as const)(
        'preserves %s legend selection when config/data changes regenerate group IDs',
        async (type) => {
            function makeData(names: string[], value: number): ChartData {
                return {
                    legend: {enabled: true},
                    series: {
                        data:
                            type === 'bar-x'
                                ? names.map((name) => ({
                                      type,
                                      name,
                                      data: [{x: 1, y: value}],
                                  }))
                                : [{type, data: names.map((name) => ({name, value}))}],
                    },
                };
            }
            const data = makeData(['Plan', 'Actual'], 40);
            const props = getProps(data);
            const {result, rerender} = renderHook(useChartInnerProps, {initialProps: props});
            await waitFor(() => expect(result.current.shapesReady).toBe(true));
            const original = result.current.allPreparedSeries ?? [];
            const planId = original.find((series) => series.name === 'Plan')?.legend.groupId ?? '';
            const actualId =
                original.find((series) => series.name === 'Actual')?.legend.groupId ?? '';
            act(() =>
                result.current.handleLegendItemClick({id: planId, name: 'Plan', metaKey: true}),
            );
            await waitFor(() => expect(result.current.activeLegendItems).toEqual([actualId]));
            rerender({
                ...props,
                data: {
                    ...makeData(['Actual', 'Plan'], 50),
                    legend: {enabled: true, position: 'top'},
                },
            });
            await waitFor(() => expect(result.current.allPreparedSeries).not.toBe(original));
            expect(
                result.current.preparedSeries
                    .filter((series) => series.visible)
                    .map((series) => series.name),
            ).toEqual(['Actual']);
            const nextPlanId =
                result.current.preparedSeries.find((series) => series.name === 'Plan')?.legend
                    .groupId ?? '';
            act(() =>
                result.current.handleLegendItemClick({id: nextPlanId, name: 'Plan', metaKey: true}),
            );
            await waitFor(() =>
                expect(result.current.preparedSeries.every((series) => series.visible)).toBe(true),
            );
        },
    );
});

test('preserves legend selection references across view updates and invalidates on selection changes', async () => {
    const getContext = jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
        measureText: (text: string) => ({
            width: text.length * 6,
            fontBoundingBoxAscent: 10,
            fontBoundingBoxDescent: 2,
            actualBoundingBoxLeft: 0,
            actualBoundingBoxRight: text.length * 6,
        }),
    } as CanvasRenderingContext2D);
    const data: ChartData = {
        chart: {zoom: {enabled: true, type: 'x'}},
        legend: {enabled: true},
        xAxis: {type: 'datetime'},
        series: {
            data: [
                {
                    type: 'line',
                    name: 'Dates',
                    legend: {groupId: 'dates'},
                    data: [
                        {x: 0, y: 1},
                        {x: 1, y: 2},
                        {x: 2, y: 3},
                    ],
                },
            ],
        },
    };
    let props: Parameters<typeof useChartInnerProps>[0] = {
        data,
        width: 600,
        height: 400,
        clipPathId: 'test',
        dispatcher: dispatch(),
        htmlLayout: null,
        plotNode: null,
        updateRangeSliderState: jest.fn(),
        updateZoomState: jest.fn(),
        zoomState: {},
    };

    try {
        const {result, rerender} = renderHook(useChartInnerProps, {initialProps: props});
        await waitFor(() => expect(result.current.shapesReady).toBe(true));
        const activeLegendItems = result.current.activeLegendItems;
        const allPreparedSeries = result.current.allPreparedSeries;
        expect(activeLegendItems).toEqual(['dates']);

        const viewUpdates: Partial<typeof props>[] = [
            {width: 800},
            {zoomState: {x: [1, 2]}},
            {zoomState: {}, rangeSliderState: {min: 0, max: 1}},
        ];
        for (const update of viewUpdates) {
            const previousShapes = result.current.shapesBySeriesType;
            props = {...props, ...update};
            rerender(props);
            await waitFor(() => expect(result.current.shapesBySeriesType).not.toBe(previousShapes));
            expect(result.current.activeLegendItems).toBe(activeLegendItems);
            expect(result.current.allPreparedSeries).toBe(allPreparedSeries);
        }

        act(() => {
            result.current.handleLegendItemClick({id: 'dates', name: 'Dates', metaKey: true});
        });
        await waitFor(() => expect(result.current.activeLegendItems).toEqual([]));
        expect(result.current.activeLegendItems).not.toBe(activeLegendItems);

        const nextData: ChartData = {
            ...data,
            series: {data: [{...data.series.data[0], visible: false}]},
        };
        rerender({...props, data: nextData});
        await waitFor(() => expect(result.current.allPreparedSeries).not.toBe(allPreparedSeries));
    } finally {
        getContext.mockRestore();
    }
});

test('skipping a hidden gradient avoids reference layout work until it becomes visible', async () => {
    const getContext = jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
        measureText: (text: string) => ({
            width: text.length * 6,
            fontBoundingBoxAscent: 10,
            fontBoundingBoxDescent: 2,
            actualBoundingBoxLeft: 0,
            actualBoundingBoxRight: text.length * 6,
        }),
    } as CanvasRenderingContext2D);
    const prepareReference = jest.spyOn(gradientReference, 'prepareGradientReference');
    const points = [
        {x: 0, y: 1},
        {x: 1, y: 2},
        {x: 2, y: 3},
    ];
    const data: ChartData = {
        chart: {zoom: {enabled: true, type: 'x'}},
        series: {
            data: [
                {
                    type: 'line',
                    name: 'Solid',
                    data: points,
                },
                {
                    type: 'line',
                    name: 'Gradient',
                    legend: {groupId: 'gradient'},
                    color: {
                        type: 'linear-gradient',
                        stops: [
                            {offset: 0, color: '#000000'},
                            {offset: 1, color: '#ffffff'},
                        ],
                    },
                    data: points,
                },
            ],
        },
    };
    const props: Parameters<typeof useChartInnerProps>[0] = {
        data,
        width: 600,
        height: 400,
        clipPathId: 'test',
        dispatcher: dispatch(),
        htmlLayout: null,
        plotNode: null,
        updateRangeSliderState: jest.fn(),
        updateZoomState: jest.fn(),
        zoomState: {x: [1, 2]},
    };

    try {
        const {result, rerender} = renderHook(useChartInnerProps, {initialProps: props});
        await waitFor(() => expect(result.current.gradientReference).toBeDefined());
        expect(result.current.gradientReference).not.toHaveProperty('axisData');
        expect(result.current.boundsHeight).toBeGreaterThan(0);
        expect(prepareReference).toHaveBeenCalledTimes(1);
        prepareReference.mockClear();

        act(() => {
            result.current.handleLegendItemClick({
                id: 'gradient',
                name: 'Gradient',
                metaKey: true,
            });
        });
        await waitFor(() => expect(result.current.activeLegendItems).not.toContain('gradient'));
        expect(prepareReference).not.toHaveBeenCalled();
        expect(result.current.gradientReference).toBeUndefined();

        const previousWidth = result.current.boundsWidth;
        rerender({...props, width: 800});
        await waitFor(() => expect(result.current.boundsWidth).toBeGreaterThan(previousWidth));
        expect(prepareReference).not.toHaveBeenCalled();

        act(() => {
            result.current.handleLegendItemClick({
                id: 'gradient',
                name: 'Gradient',
                metaKey: true,
            });
        });
        await waitFor(() => expect(result.current.gradientReference).toBeDefined());
        expect(prepareReference).toHaveBeenCalledTimes(1);
    } finally {
        prepareReference.mockRestore();
        getContext.mockRestore();
    }
});
