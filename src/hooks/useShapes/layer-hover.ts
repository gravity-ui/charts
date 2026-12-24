import type {HoverHandler, HoverState} from '~core/shapes/hover-state';

export function createLayerHover() {
    const listeners = new Set<HoverHandler>();
    let state: HoverState | null = null;

    function subscribe(listener: HoverHandler) {
        listeners.add(listener);
        listener(state);
        return () => {
            listeners.delete(listener);
            listener(null);
        };
    }

    function update(next: HoverState | null) {
        state = next;
        for (const listener of listeners) {
            listener(state);
        }
    }

    return {subscribe, update};
}

export type SubscribeToHover = ReturnType<typeof createLayerHover>['subscribe'];
