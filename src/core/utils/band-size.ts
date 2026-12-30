import type {AxisDomain, AxisScale} from 'd3-axis';

import {isBandScale} from '../utils';

interface BandSizeArgs {
    domain: readonly (AxisDomain | null | undefined)[];
    scale: AxisScale<AxisDomain> | undefined;
}

export function getBandSize({domain, scale}: BandSizeArgs) {
    if (!scale || !domain.length) {
        return 0;
    }

    if (isBandScale(scale)) {
        return scale.bandwidth();
    }

    const distinct = new Set<number>();
    for (const value of domain) {
        const position = Number(value);
        if (value !== null && value !== undefined && Number.isFinite(position)) {
            distinct.add(position);
        }
    }
    if (!distinct.size) return 0;

    const range = scale.range();
    const plotSize = Math.abs(range[0] - range[1]);
    if (distinct.size === 1) return plotSize;

    // Neighboring coordinates on a continuous axis can be far apart in the input array.
    const positions = [...distinct].sort((a, b) => a - b);
    let bandSize = plotSize / (positions.length - 1);
    let previous = scale(positions[0]);
    for (let i = 1; i < positions.length; i++) {
        const current = scale(positions[i]);
        if (typeof previous === 'number' && typeof current === 'number') {
            bandSize = Math.min(bandSize, Math.abs(current - previous));
        }
        previous = current;
    }
    return bandSize;
}
