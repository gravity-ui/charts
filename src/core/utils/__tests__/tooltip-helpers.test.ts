import type {LayerIndexes, ShapePoint} from '../tooltip-helpers';
import {getClosestPointsByXValue} from '../tooltip-helpers';

type TestPoint = ShapePoint<{name: string}, {id: string}>;

const X = 100;

function createPoint(
    id: string,
    y: number,
    overrides: Partial<TestPoint> = {},
    name = id,
): TestPoint {
    return {x: X, y0: y, y1: y, data: {name}, series: {id}, ...overrides};
}

function getResult(points: TestPoint[], y: number, layerIndexes?: LayerIndexes) {
    const result = getClosestPointsByXValue(X, y, points, layerIndexes);
    return {
        rows: result.map((p) => p.data.name),
        closest: result.filter((p) => p.closest).map((p) => p.data.name),
    };
}

describe('getClosestPointsByXValue: points without a finite position', () => {
    it.each([
        ['above', 199],
        ['below', 201],
    ])('chooses the drawn point with the pointer %s it', (_position, y) => {
        const points = [createPoint('undrawn', NaN), createPoint('drawn', 200)];

        expect(getResult(points, y)).toEqual({rows: ['drawn', 'undrawn'], closest: ['drawn']});
    });

    it.each([
        ['above', 199],
        ['below', 201],
    ])(
        'ignores a smaller measured distance with the pointer %s the drawn point',
        (_position, y) => {
            const points = [
                createPoint('undrawn', NaN, {distance: 0}),
                createPoint('drawn', 200, {distance: 10}),
            ];

            expect(getResult(points, y)).toEqual({rows: ['drawn', 'undrawn'], closest: ['drawn']});
        },
    );

    it('chooses the drawn point within one series', () => {
        const points = [
            createPoint('series', NaN, {}, 'undrawn'),
            createPoint('series', 200, {}, 'drawn'),
        ];

        expect(getResult(points, 201)).toEqual({rows: ['drawn'], closest: ['drawn']});
    });

    it('chooses the drawn point when the other one has a closer source X', () => {
        const points = [
            createPoint('undrawn', NaN, {sourceX: X}),
            createPoint('drawn', 200, {sourceX: X + 0.4}),
        ];

        expect(getResult(points, 201)).toEqual({rows: ['drawn', 'undrawn'], closest: ['drawn']});
    });

    it('chooses the hit-tested shape over a nearer series without a position', () => {
        const points = [
            createPoint('undrawn', NaN, {distance: 0}),
            createPoint('drawn', 200, {hitTest: {distance: 10, priority: 0}}),
        ];

        expect(getResult(points, 201)).toEqual({rows: ['drawn', 'undrawn'], closest: ['drawn']});
    });

    it('ignores the upper layer of a point without a position on equal distances', () => {
        const points = [
            createPoint('undrawn', NaN, {distance: 0}),
            createPoint('drawn', 200, {hitTest: {distance: 0, priority: 0}}),
        ];
        const layerIndexes = new Map([
            ['drawn', 0],
            ['undrawn', 1],
        ]);

        expect(getResult(points, 200, layerIndexes)).toEqual({
            rows: ['drawn', 'undrawn'],
            closest: ['drawn'],
        });
    });

    it('does not move to the column of a hit without a position', () => {
        const points = [
            createPoint('undrawn', NaN, {x: X + 50, hitTest: {distance: 0, priority: 0}}),
            createPoint('drawn', 200),
        ];

        expect(getResult(points, 200)).toEqual({rows: ['drawn'], closest: ['drawn']});
    });

    it('keeps the column of a hit under a point without a position', () => {
        const points = [
            createPoint('undrawn', NaN, {distance: 0}),
            createPoint('drawn', 200, {x: X + 50, hitTest: {distance: 0, priority: 0}}),
        ];
        const layerIndexes = new Map([
            ['drawn', 0],
            ['undrawn', 1],
        ]);

        expect(getResult(points, 200, layerIndexes)).toEqual({rows: ['drawn'], closest: ['drawn']});
    });

    it('still chooses one point when none has a position', () => {
        const {rows, closest} = getResult([createPoint('a', NaN), createPoint('b', NaN)], 200);

        expect(rows).toEqual(['a', 'b']);
        expect(closest).toHaveLength(1);
    });
});
