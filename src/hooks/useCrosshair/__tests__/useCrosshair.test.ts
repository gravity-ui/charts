/** @jest-environment jsdom */

import {act, renderHook} from '@testing-library/react';
import {dispatch} from 'd3-dispatch';
import {scaleLinear, scaleLog} from 'd3-scale';
import {select} from 'd3-selection';

import type {PreparedXAxis, PreparedYAxis} from '~core/axes/types';
import type {PreparedSplit} from '~core/layout/split-types';
import {EventType} from '~core/utils';

import {useCrosshair} from '..';

test('snapped crosshairs skip points without a valid axis position', () => {
    const plotElement = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    const dispatcher = dispatch(EventType.HOVER_SHAPE);
    const crosshair = {enabled: true, snap: true, dashStyle: 'Solid'};
    const props = {
        resetKey: {seriesData: undefined, axes: []},
        xAxis: {type: 'linear', crosshair} as PreparedXAxis,
        yAxes: [{type: 'logarithmic', plotIndex: 0, crosshair}] as PreparedYAxis[],
        width: 200,
        height: 300,
        xScale: scaleLinear().domain([0, 2]).range([0, 200]),
        yScale: [scaleLog().domain([1, 1000]).range([300, 0])],
        split: {plots: [{top: 0, height: 300}]} as PreparedSplit,
        plotElement,
        dispatcher,
        boundsOffsetLeft: 0,
        boundsOffsetTop: 0,
    };
    renderHook(() => useCrosshair(props));
    const hover = (data: {x: number; y: number} | null) => {
        act(() => {
            dispatcher.call(
                EventType.HOVER_SHAPE,
                undefined,
                [{data, series: {type: 'line'}, closest: true}],
                [0, 0],
            );
        });
        return select(plotElement)
            .selectAll<SVGPathElement, unknown>('path')
            .nodes()
            .map((path) => path.getAttribute('d'));
    };

    expect(hover(null)).toEqual([]);
    expect(hover({x: 0, y: 10})).toEqual(['M0,0L0,300', 'M0,200L200,200']);
    expect(hover({x: 1, y: 0})).toEqual(['M100,0L100,300']);
});
