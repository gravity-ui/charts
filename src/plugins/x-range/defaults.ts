import {DEFAULT_HOVER_STATE, DEFAULT_INACTIVE_STATE} from '~core/constants';
import {
    DEFAULT_BAR_BAND_PADDING,
    DEFAULT_BAR_MAX_WIDTH,
    DEFAULT_BAR_PADDING,
} from '~core/shapes/bar-constants';
import type {ChartSeriesOptions} from '~core/types';

export const xRangeDefaults = {
    barMaxWidth: DEFAULT_BAR_MAX_WIDTH,
    barPadding: DEFAULT_BAR_PADDING,
    groupPadding: DEFAULT_BAR_BAND_PADDING,
    borderRadius: 0,
    states: {
        hover: {...DEFAULT_HOVER_STATE},
        inactive: {...DEFAULT_INACTIVE_STATE},
    },
} satisfies NonNullable<ChartSeriesOptions['x-range']>;
