import type {AxisDomain, AxisScale} from 'd3-axis';

import {isBandScale} from '../utils';

interface BandSizeArgs {
    domain: AxisDomain[];
    scale: AxisScale<AxisDomain> | undefined;
    /** Domain edges that must fit a band centered on a single coordinate. */
    fitSingleBand?: {min: boolean; max: boolean};
}

export function getBandSize({domain, scale, fitSingleBand}: BandSizeArgs) {
    if (!scale || !domain.length) {
        return 0;
    }

    if (isBandScale(scale)) {
        return scale.bandwidth();
    }

    const distinct = new Set<number>();
    for (const value of domain) {
        const position = Number(value);
        if (value !== null && Number.isFinite(position)) {
            distinct.add(position);
        }
    }
    if (!distinct.size) {
        return 0;
    }

    const range = scale.range();
    const plotSize = Math.abs(range[0] - range[1]);
    if (distinct.size === 1) {
        if (!fitSingleBand) {
            return plotSize;
        }
        const [value] = distinct;
        const center = scale(value);
        if (center === undefined) {
            return plotSize;
        }
        return Math.min(
            plotSize,
            fitSingleBand.min ? 2 * Math.abs(center - range[0]) : plotSize,
            fitSingleBand.max ? 2 * Math.abs(center - range[1]) : plotSize,
        );
    }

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
