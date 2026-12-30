import type {AxisCrosshair, BaseTextStyle, ChartAxis, ChartAxisType} from '../../types';
import {DASH_STYLE} from '../line-styles';

export const axisLabelsDefaults = {
    margin: 10,
    padding: 4,
    fontSize: 11,
    maxWidth: 80,
};

type AxisTitleDefaults = Required<ChartAxis['title']> & {
    style: BaseTextStyle;
};

type AxisCrosshairDefaults = Required<AxisCrosshair>;

const axisTitleDefaults: AxisTitleDefaults = {
    text: '',
    margin: 0,
    style: {
        fontSize: '14px',
    },
    align: 'center',
    maxRowCount: 1,
};

export const axisCrosshairDefaults: AxisCrosshairDefaults = {
    enabled: false,
    color: 'var(--g-color-line-generic)',
    width: 1,
    snap: true,
    dashStyle: DASH_STYLE.Solid,
    opacity: 1,
    layerPlacement: 'after',
};

export const xAxisTitleDefaults: AxisTitleDefaults = {
    ...axisTitleDefaults,
    margin: 4,
};

export const yAxisTitleDefaults: AxisTitleDefaults = {
    ...axisTitleDefaults,
    margin: 8,
};

export const axisTickMarksDefaults = {
    enabled: false,
    length: 6,
};

export const DEFAULT_X_TICKS_COUNT = 10;
export const DEFAULT_X_AXIS_MAX_PADDING = '1%';
export const DEFAULT_Y_AXIS_MAX_PADDING = '5%';

export const DEFAULT_AXIS_TYPE: ChartAxisType = 'linear';

export const PLOT_LINE_HOVER_THRESHOLD = 4;
