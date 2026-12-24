import {createHoverUpdater} from '../hover-opacity';
import {resolveSeriesHoverState} from '../hover-state';

test('hovering a point keeps its entire series active', () => {
    const point = {};
    const state = resolveSeriesHoverState(
        {series: {id: 'a'}, point},
        {enabled: true, opacity: 0},
        (item) => item.point,
    );

    expect(state?.isHovered(point)).toBe(true);
    expect(state?.isHovered('a')).toBe(false);
    expect(state?.isActive('a')).toBe(true);
    expect(state?.isActive('b')).toBe(false);
});

test('updates grouped elements only when their opacity changes', () => {
    const apply = jest.fn();
    const update = createHoverUpdater<string>((add) => {
        add('a', 'active');
        add('b', 'label');
        add('b', 'marker');
    }, apply);
    const state = resolveSeriesHoverState([{series: {id: 'a'}}], {enabled: true, opacity: 0});

    update(state);
    update(state);
    update(null);

    expect(apply.mock.calls).toEqual([
        ['label', 0],
        ['marker', 0],
        ['label', null],
        ['marker', null],
    ]);
});
