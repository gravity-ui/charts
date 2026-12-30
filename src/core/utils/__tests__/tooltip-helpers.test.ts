import get from 'lodash/get';

import type {ShapePoint} from '../tooltip-helpers';
import {getClosestPointsByXValue} from '../tooltip-helpers';

const X = 100;

function createPoint(name: string, y: number, overrides: Partial<ShapePoint> = {}) {
    return {
        x: X,
        y0: y,
        y1: y,
        data: {name},
        series: {id: name},
        ...overrides,
    } as unknown as ShapePoint;
}

function getResult(points: ShapePoint[]) {
    const result = getClosestPointsByXValue(X, 201, points);
    return {
        rows: result.map((p) => get(p.data, 'name')),
        closest: result.filter((p) => p.closest).map((p) => get(p.data, 'name')),
    };
}

describe('getClosestPointsByXValue: points without a finite position', () => {
    it.each<[string, Partial<ShapePoint>, Partial<ShapePoint>]>([
        ['no distances', {}, {}],
        ['a smaller distance of the undrawn point', {distance: 0}, {distance: 10}],
        ['a closer source X of the undrawn point', {sourceX: X}, {sourceX: X + 0.4}],
        ['a hit-tested drawn point', {distance: 0}, {hitTest: {distance: 10, priority: 0}}],
    ])('chooses the drawn point: %s', (_case, undrawn, drawn) => {
        const points = [createPoint('undrawn', NaN, undrawn), createPoint('drawn', 200, drawn)];

        expect(getResult(points)).toEqual({rows: ['drawn', 'undrawn'], closest: ['drawn']});
    });

    it('chooses the drawn point within one series', () => {
        const series = {id: 'series'} as ShapePoint['series'];
        const points = [createPoint('undrawn', NaN, {series}), createPoint('drawn', 200, {series})];

        expect(getResult(points)).toEqual({rows: ['drawn'], closest: ['drawn']});
    });

    it('still chooses one point when none has a position', () => {
        const {rows, closest} = getResult([createPoint('a', NaN), createPoint('b', NaN)]);

        expect(rows).toEqual(['a', 'b']);
        expect(closest).toHaveLength(1);
    });
});
