import {DEFAULT_HOVER_STATE, DEFAULT_INACTIVE_STATE} from '~core/constants';
import {DEFAULT_BAR_MAX_WIDTH, DEFAULT_BAR_PADDING} from '~core/shapes/bar-constants';
import type {ChartSeriesOptions} from '~core/types';

export const waterfallDefaults = {
    barMaxWidth: DEFAULT_BAR_MAX_WIDTH,
    barPadding: DEFAULT_BAR_PADDING,
    states: {
        hover: {...DEFAULT_HOVER_STATE},
        inactive: {...DEFAULT_INACTIVE_STATE},
    },
} satisfies NonNullable<ChartSeriesOptions['waterfall']>;
