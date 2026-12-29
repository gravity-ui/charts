import {
    DEFAULT_BAR_BAND_PADDING,
    MIN_BAR_GAP,
    MIN_BAR_GROUP_GAP,
    MIN_BAR_WIDTH,
} from './bar-constants';

interface BarWidthSeries {
    grouping: boolean;
    stackBarPadding: number;
    stackBarMaxWidth: number;
}

export function getBarBandContentSize(bandSize: number, padding = DEFAULT_BAR_BAND_PADDING) {
    return Math.max(0, bandSize - Math.max(bandSize * padding, MIN_BAR_GROUP_GAP));
}

export function getBarWidth(slotSize: number, padding: number, maxWidth: number) {
    const gap = Math.max(slotSize * padding, MIN_BAR_GAP);
    return Math.max(MIN_BAR_WIDTH, Math.min(slotSize - gap, maxWidth));
}

/** Keep a centered stroke inside its slot, even when the slot is narrower than one pixel. */
export function getStrokedBarLayout(
    slot: number,
    padding: number,
    maxWidth: number,
    stroke: number,
) {
    if (slot <= 0) {
        return {width: 0, borderWidth: 0, step: 0};
    }
    const borderWidth = stroke < slot ? stroke : 0;
    const width = Math.min(slot - borderWidth, getBarWidth(slot, padding, maxWidth));
    const gap = Math.max(borderWidth, MIN_BAR_GAP, slot * padding);
    return {width, borderWidth, step: Math.min(slot, width + gap)};
}

export function getBarWidthBySeries<T extends BarWidthSeries>(
    series: T[],
    barSlotSize: number,
    groupSize: number,
) {
    return new Map(
        series.map((s) => [
            s,
            getBarWidth(
                s.grouping === false ? groupSize : barSlotSize,
                s.stackBarPadding,
                s.stackBarMaxWidth,
            ),
        ]),
    );
}

/** Expand grouped slots only for drawn series with wider individual limits. */
export function getBarLayout(
    series: Iterable<BarWidthSeries>,
    slotSize: number,
    padding: number,
    maxWidth: number,
) {
    const sharedWidth = getBarWidth(slotSize, padding, maxWidth);
    const sharedGap = Math.max(slotSize * padding, MIN_BAR_GAP);
    let width = sharedWidth;
    for (const s of series) {
        if (s.grouping !== false && s.stackBarMaxWidth > maxWidth) {
            width = Math.max(width, getBarWidth(slotSize, s.stackBarPadding, s.stackBarMaxWidth));
        }
    }
    // A wider bar consumes its slot's gap; preserving both would overflow the category band.
    const gap =
        width > sharedWidth
            ? Math.max(MIN_BAR_GAP, Math.min(sharedGap, slotSize - width))
            : sharedGap;
    return {width, gap};
}
