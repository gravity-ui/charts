import type {BaseType, Selection} from 'd3-selection';

import type {HoverHandler, HoverKey, HoverState} from './hover-state';

export function getInactiveOpacity(state: HoverState | null, key: HoverKey) {
    return state && !state.isActive(key) ? (state.inactive?.opacity ?? null) : null;
}

interface HoverGroup<T> {
    opacity: number | null;
    items: T[];
}

export function createHoverUpdater<T>(
    collect: (add: (key: HoverKey, item: T) => void) => void,
    apply: (item: T, opacity: number | null) => void,
): HoverHandler {
    let groups: Map<HoverKey, HoverGroup<T>> | undefined;

    return (state) => {
        if (!groups) {
            if (!state?.inactive) {
                return;
            }

            const index = new Map<HoverKey, HoverGroup<T>>();
            collect((key, item) => {
                const group = index.get(key);
                if (group) {
                    group.items.push(item);
                } else {
                    index.set(key, {opacity: null, items: [item]});
                }
            });
            groups = index;
        }

        for (const [key, group] of groups) {
            const opacity = getInactiveOpacity(state, key);
            if (group.opacity !== opacity) {
                group.opacity = opacity;
                for (const item of group.items) {
                    apply(item, opacity);
                }
            }
        }
    };
}

export function createSvgHoverUpdater<E extends SVGElement, D, P extends BaseType, PD>(
    selection: Selection<E, D, P, PD>,
    getKey: (datum: D) => HoverKey,
) {
    return createHoverUpdater<E>(
        (add) => {
            selection.each(function (datum) {
                add(getKey(datum), this);
            });
        },
        (element, opacity) => {
            if (opacity === null) {
                element.removeAttribute('opacity');
            } else {
                element.setAttribute('opacity', String(opacity));
            }
        },
    );
}
