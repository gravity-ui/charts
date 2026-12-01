import {DEFAULT_HOVER_STATE, DEFAULT_INACTIVE_STATE} from '~core/constants';
import type {ChartSeriesOptions} from '~core/types';

export const areaRangeDefaults = {
    states: {
        hover: {...DEFAULT_HOVER_STATE},
        inactive: {...DEFAULT_INACTIVE_STATE},
    },
} satisfies NonNullable<ChartSeriesOptions['area-range']>;
