import type {BaseType, Selection} from 'd3-selection';

import type {BasicInactiveState} from '../types';

/** Series ID or point identity. */
export type OpacityKey = string | object;

export type OpacityLabel = {series: {id: string}} | {opacityKey: OpacityKey};

type ApplyOpacity = (opacity: number | null) => void;

interface OpacityGroup {
    opacity: number | null;
    targets: Set<ApplyOpacity>;
}

/** Return null from the resolver to restore the normal opacity. */
export function createOpacityGroups(inactive: BasicInactiveState) {
    const groups = new Map<OpacityKey, OpacityGroup>();
    const labelCleanups: (() => void)[] = [];

    function register(key: OpacityKey, apply: ApplyOpacity) {
        let group = groups.get(key);
        if (!group) {
            group = {opacity: null, targets: new Set()};
            groups.set(key, group);
        }
        group.targets.add(apply);
        if (group.opacity !== null) {
            apply(group.opacity);
        }

        return () => {
            if (group.opacity !== null) {
                apply(null);
            }
            group.targets.delete(apply);
            if (!group.targets.size) {
                groups.delete(key);
            }
        };
    }

    function registerSvg<E extends SVGElement, D, P extends BaseType, PD>(
        selection: Selection<E, D, P, PD>,
        getKey: (datum: D) => OpacityKey,
    ) {
        const elementsByKey = new Map<OpacityKey, E[]>();
        selection.each(function (datum) {
            const key = getKey(datum);
            const elements = elementsByKey.get(key);
            if (elements) {
                elements.push(this);
            } else {
                elementsByKey.set(key, [this]);
            }
        });
        const cleanups = Array.from(elementsByKey, ([key, elements]) =>
            register(key, (opacity) => {
                for (const element of elements) {
                    if (opacity === null) {
                        element.removeAttribute('opacity');
                    } else {
                        element.setAttribute('opacity', String(opacity));
                    }
                }
            }),
        );
        return () => cleanups.forEach((cleanup) => cleanup());
    }

    function registerLabels<E extends SVGElement, D extends OpacityLabel, P extends BaseType, PD>(
        selection: Selection<E, D, P, PD>,
    ) {
        labelCleanups.push(
            registerSvg(selection, (label) =>
                'opacityKey' in label ? label.opacityKey : label.series.id,
            ),
        );
    }

    function clearLabels() {
        for (const cleanup of labelCleanups) {
            cleanup();
        }
        labelCleanups.length = 0;
    }

    function update(resolve: (key: OpacityKey) => number | null) {
        for (const [key, group] of groups) {
            const opacity = resolve(key);
            if (group.opacity !== opacity) {
                group.opacity = opacity;
                for (const apply of group.targets) {
                    apply(opacity);
                }
            }
        }
    }

    return {inactive, register, registerSvg, registerLabels, clearLabels, update};
}

export type OpacityGroups = ReturnType<typeof createOpacityGroups>;
