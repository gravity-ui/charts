import type {LinearGradient} from '../../types';
import {
    getBrighterGradient,
    getGradientColorAtPoint,
    getGradientMidColor,
    gradientAngleToCoords,
    isLinearGradient,
    setGradientPointFills,
} from '../gradient';

const BBOX = {xMin: 0, xMax: 100, yMin: 0, yMax: 50};

describe('gradientAngleToCoords', () => {
    test.each([
        [0, {x1: 50, y1: 50, x2: 50, y2: 0}],
        [45, {x1: 12.5, y1: 62.5, x2: 87.5, y2: -12.5}],
        [90, {x1: 0, y1: 25, x2: 100, y2: 25}],
        [180, {x1: 50, y1: 0, x2: 50, y2: 50}],
        [270, {x1: 100, y1: 25, x2: 0, y2: 25}],
    ])('converts the CSS angle %d to SVG coordinates', (angle, expected) => {
        const actual = gradientAngleToCoords(angle, BBOX);

        expect(actual.x1).toBeCloseTo(expected.x1);
        expect(actual.y1).toBeCloseTo(expected.y1);
        expect(actual.x2).toBeCloseTo(expected.x2);
        expect(actual.y2).toBeCloseTo(expected.y2);
    });
});

describe('gradient color helpers', () => {
    const gradient: LinearGradient = {
        type: 'linear-gradient',
        angle: 90,
        stops: [
            {offset: 0, color: '#ff0000'},
            {offset: 1, color: '#0000ff'},
        ],
    };

    test('clamps colors outside the gradient line', () => {
        expect(getGradientColorAtPoint(-10, 25, gradient, BBOX)).toBe('#ff0000');
        expect(getGradientColorAtPoint(110, 25, gradient, BBOX)).toBe('#0000ff');
    });

    test('stores resolved fills without overwriting configured point colors', () => {
        const points = [
            {x: 0, y: 25, color: 'green'},
            {x: 100, y: 25},
        ];

        setGradientPointFills(points, gradient);

        expect(points).toEqual([
            {x: 0, y: 25, color: 'green'},
            {x: 100, y: 25, fill: '#0000ff'},
        ]);
    });

    test.each([0, 360])(
        'uses the last stop for a horizontal bbox with the equivalent angle %d',
        (angle) => {
            expect(
                getGradientColorAtPoint(
                    50,
                    25,
                    {...gradient, angle},
                    {xMin: 0, xMax: 100, yMin: 25, yMax: 25},
                ),
            ).toBe('#0000ff');
        },
    );

    test('uses the last stop at a repeated offset', () => {
        expect(
            getGradientMidColor({
                type: 'linear-gradient',
                stops: [
                    {offset: 0, color: 'white'},
                    {offset: 0.5, color: 'red'},
                    {offset: 0.5, color: 'blue'},
                    {offset: 1, color: 'black'},
                ],
            }),
        ).toBe('blue');
    });

    test('uses stop offsets when calculating the representative middle color', () => {
        expect(
            getGradientMidColor({
                type: 'linear-gradient',
                stops: [
                    {offset: 0, color: '#ff0000'},
                    {offset: 0.25, color: '#0000ff'},
                    {offset: 1, color: '#ffffff'},
                ],
            }),
        ).toBe('rgb(85, 85, 255)');
    });

    test('brightens every valid stop without mutating the source gradient', () => {
        const source: LinearGradient = {
            type: 'linear-gradient',
            stops: [
                {offset: 0, color: '#400000'},
                {offset: 1, color: 'invalid-color'},
            ],
        };

        expect(getBrighterGradient(source, 1).stops).toEqual([
            {offset: 0, color: 'rgb(91, 0, 0)'},
            {offset: 1, color: 'invalid-color'},
        ]);
        expect(source.stops[0].color).toBe('#400000');
    });

    test.each([
        ['rgba(77, 162, 241, 0)', 'rgba(86, 180, 255, 0)'],
        ['rgba(20%, 40%, 80%, 0.0)', 'rgba(57, 114, 227, 0)'],
        ['hsla(210, 80%, 40%, 0)', 'rgba(23, 114, 204, 0)'],
        ['#4DA2F100', 'rgba(86, 180, 255, 0)'],
        ['#49e0', 'rgba(76, 170, 255, 0)'],
    ])(
        'brightens the color of a fully transparent stop %s without changing opacity',
        (color, expected) => {
            const source: LinearGradient = {
                type: 'linear-gradient',
                stops: [
                    {offset: 0, color: 'rgba(77, 162, 241, 1)'},
                    {offset: 0.5, color: 'rgba(77, 162, 241, 0.5)'},
                    {offset: 1, color},
                ],
            };

            expect(getBrighterGradient(source, 0.3).stops).toEqual([
                {offset: 0, color: 'rgb(86, 180, 255)'},
                {offset: 0.5, color: 'rgba(86, 180, 255, 0.5)'},
                {offset: 1, color: expected},
            ]);
            expect(source.stops[2].color).toBe(color);
        },
    );

    test.each([null, [], {}, {type: 'radial-gradient'}])(
        'does not identify malformed value %j as a linear gradient',
        (value) => {
            expect(isLinearGradient(value)).toBe(false);
        },
    );
});
