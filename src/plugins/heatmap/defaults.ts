import {DEFAULT_HOVER_STATE} from '~core/constants';
import type {ChartSeriesOptions} from '~core/types';

export const heatmapDefaults = {
    states: {
        hover: {...DEFAULT_HOVER_STATE},
    },
} satisfies NonNullable<ChartSeriesOptions['heatmap']>;
