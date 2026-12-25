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

export function getBarSlotLayout(slotSize: number, padding: number, maxWidth: number) {
    const gap = Math.max(slotSize * padding, MIN_BAR_GAP);
    const width = Math.max(MIN_BAR_WIDTH, Math.min(slotSize - gap, maxWidth));
    return {width, gap};
}

export function getBarWidth(slotSize: number, padding: number, maxWidth: number) {
    return getBarSlotLayout(slotSize, padding, maxWidth).width;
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
    const {width: sharedWidth, gap: sharedGap} = getBarSlotLayout(slotSize, padding, maxWidth);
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
