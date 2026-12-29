import {group} from 'd3-array';

export function resolveStackBarSizing<T extends {barPadding: number; barMaxWidth: number}>(
    series: T[],
    getStackKey: (series: T) => string,
) {
    const preparedSeries = series.map((s) => ({
        ...s,
        stackBarPadding: s.barPadding,
        stackBarMaxWidth: s.barMaxWidth,
    }));
    for (const stack of group(preparedSeries, getStackKey).values()) {
        const padding = stack.reduce(
            (value, s) => Math.max(value, s.barPadding),
            stack[0].barPadding,
        );
        const maxWidth = stack.reduce(
            (value, s) => Math.min(value, s.barMaxWidth),
            stack[0].barMaxWidth,
        );
        stack.forEach((s) => {
            s.stackBarPadding = padding;
            s.stackBarMaxWidth = maxWidth;
        });
    }

    return preparedSeries;
}
