import isNil from 'es-toolkit/compat/isNil';

import type {PreparedSeries} from '~core/series/types';

interface IdentityQueue {
    series: PreparedSeries[];
    index: number;
}

function getLegendIdentity(series: PreparedSeries) {
    return JSON.stringify([series.type, series.legend.selectionKey ?? series.name]);
}

export function reconcileLegendSelection(
    selected: string[],
    previousSeries: PreparedSeries[],
    nextSeries: PreparedSeries[],
): string[] {
    const selectedIds = new Set(selected);
    const nextIds = new Set(nextSeries.map((series) => series.legend.groupId));
    const previousIds = new Set<string>();
    const previousByIdentity = new Map<string, IdentityQueue>();

    for (const series of previousSeries) {
        previousIds.add(series.legend.groupId);
        // Reserve surviving IDs before matching regenerated groups by identity.
        if (nextIds.has(series.legend.groupId) || !isNil(series.legend.source?.groupId)) continue;
        const identity = getLegendIdentity(series);
        let queue = previousByIdentity.get(identity);
        if (!queue) {
            queue = {series: [], index: 0};
            previousByIdentity.set(identity, queue);
        }
        queue.series.push(series);
    }

    const result = new Set<string>();
    for (const series of nextSeries) {
        let visible: boolean;
        if (previousIds.has(series.legend.groupId)) {
            visible = selectedIds.has(series.legend.groupId);
        } else if (isNil(series.legend.source?.groupId)) {
            const queue = previousByIdentity.get(getLegendIdentity(series));
            const previous = queue?.series[queue.index++];
            visible = previous ? selectedIds.has(previous.legend.groupId) : series.visible;
        } else {
            visible = series.visible;
        }
        if (visible) result.add(series.legend.groupId);
    }
    return [...result];
}
