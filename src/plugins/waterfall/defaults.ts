import {DEFAULT_BAR_MAX_WIDTH, DEFAULT_BAR_PADDING} from '~core/shapes/bar-constants';
import type {ChartSeriesOptions} from '~core/types';

export const waterfallDefaults = {
    barMaxWidth: DEFAULT_BAR_MAX_WIDTH,
    barPadding: DEFAULT_BAR_PADDING,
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
} satisfies NonNullable<ChartSeriesOptions['waterfall']>;
