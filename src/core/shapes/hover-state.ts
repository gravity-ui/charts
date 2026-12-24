import type {BasicInactiveState} from '../types';

export type HoverKey = string | object;

export interface HoverState {
    isHovered: (key: unknown) => boolean;
    isActive: (key: HoverKey) => boolean;
    inactive?: BasicInactiveState;
}

export type HoverHandler = (state: HoverState | null) => void;

function createMatcher<T>(selected: T | T[], getKey: (item: T) => unknown) {
    if (Array.isArray(selected)) {
        const keys = new Set(selected.map(getKey));
        return (key: unknown) => keys.has(key);
    }

    const selectedKey = getKey(selected);
    return (key: unknown) => key === selectedKey;
}

export function resolveHoverState<T>(
    selected: T | T[] | undefined,
    inactive: BasicInactiveState | undefined,
    getActiveKey: (item: T) => HoverKey,
    getHoverKey?: (item: T) => unknown,
): HoverState | null {
    if (!selected || (Array.isArray(selected) && !selected.length)) {
        return null;
    }

    const matchesActive = createMatcher(selected, getActiveKey);
    return {
        isHovered: getHoverKey ? createMatcher(selected, getHoverKey) : matchesActive,
        isActive: (key) => !inactive?.enabled || matchesActive(key),
        inactive: inactive?.enabled ? inactive : undefined,
    };
}

export function resolveSeriesHoverState<T extends {series: {id: string}}>(
    selected: T | T[] | undefined,
    inactive: BasicInactiveState | undefined,
    getHoverKey?: (item: T) => unknown,
) {
    return resolveHoverState(selected, inactive, (item) => item.series.id, getHoverKey);
}
