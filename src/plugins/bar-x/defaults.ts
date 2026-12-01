import {
    DEFAULT_BAR_BAND_PADDING,
    DEFAULT_BAR_MAX_WIDTH,
    DEFAULT_BAR_PADDING,
} from '~core/shapes/bar-constants';
import type {ChartSeriesOptions} from '~core/types';

export const barXDefaults = {
    barMaxWidth: DEFAULT_BAR_MAX_WIDTH,
    barPadding: DEFAULT_BAR_PADDING,
    groupPadding: DEFAULT_BAR_BAND_PADDING,
    stackGap: 1,
    states: {
        hover: {
            enabled: true,
            brightness: 0.3,
        },
        inactive: {
            enabled: false,
            opacity: 0.5,
        },
    },
} satisfies NonNullable<ChartSeriesOptions['bar-x']>;
