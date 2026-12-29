import {
    DEFAULT_BAR_BAND_PADDING,
    DEFAULT_BAR_MAX_WIDTH,
    DEFAULT_BAR_PADDING,
    DEFAULT_HOVER_STATE,
    DEFAULT_INACTIVE_STATE,
    SymbolType,
} from '@gravity-ui/charts/core';

import type {BoxplotSeriesOptions} from './public-types.js';

export const boxplotDefaults = {
    groupPadding: DEFAULT_BAR_BAND_PADDING,
    barPadding: DEFAULT_BAR_PADDING,
    barMaxWidth: DEFAULT_BAR_MAX_WIDTH,
    borderWidth: 1,
    borderRadius: 0,
    median: {lineWidth: 2, lineColor: 'var(--g-color-text-primary)'},
    whiskers: {lineWidth: 1, capWidth: '50%'},
    outliers: {marker: {radius: 3, borderWidth: 0, symbol: SymbolType.Circle}},
    states: {hover: DEFAULT_HOVER_STATE, inactive: DEFAULT_INACTIVE_STATE},
} satisfies BoxplotSeriesOptions;

export function getMarkerGeometry(options?: BoxplotSeriesOptions) {
    const marker = options?.outliers?.marker;
    const defaults = boxplotDefaults.outliers.marker;
    return {
        symbolType: marker?.symbol ?? defaults.symbol,
        radius: marker?.radius ?? defaults.radius,
        strokeWidth: marker?.borderWidth ?? defaults.borderWidth,
    };
}

export function getStrokeWidths(options?: BoxplotSeriesOptions) {
    return {
        borderWidth: options?.borderWidth ?? boxplotDefaults.borderWidth,
        whiskerWidth: options?.whiskers?.lineWidth ?? boxplotDefaults.whiskers.lineWidth,
        medianWidth: options?.median?.lineWidth ?? boxplotDefaults.median.lineWidth,
    };
}
