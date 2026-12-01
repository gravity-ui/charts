import {DEFAULT_HOVER_STATE} from '~core/constants';
import type {ChartSeriesOptions} from '~core/types';

export const funnelDefaults = {
    states: {
        hover: {...DEFAULT_HOVER_STATE},
    },
} satisfies NonNullable<ChartSeriesOptions['funnel']>;
