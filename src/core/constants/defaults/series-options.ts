import type {BasicHoverState, BasicInactiveState, ChartSeriesRangeSliderOptions} from '../../types';

export const DEFAULT_HOVER_STATE: Required<BasicHoverState> = {
    enabled: true,
    brightness: 0.3,
};

export const DEFAULT_INACTIVE_STATE: Required<BasicInactiveState> = {
    enabled: false,
    opacity: 0.5,
};

export const seriesRangeSliderOptionsDefaults: Required<ChartSeriesRangeSliderOptions> = {
    visible: true,
};
