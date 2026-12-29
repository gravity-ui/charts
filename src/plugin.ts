/** Authoring API for external series. No plugin registration side effects. */
export {defineSeriesPlugin} from './core/series/external';
export type {DefinedPlugin} from './core/series/external';
export type {
    SeriesPlugin,
    SeriesPluginTypes,
    PrepareShapeDataArgs,
    RenderShapesArgs,
    ValidateSeriesArgs,
    TooltipRowDef,
} from './core/series/plugin';
export type {BasePreparedSeries} from './core/series/types';
export type {SeriesShapeData, SvgLabel} from './core/shapes/types';
export type {InteractionElement} from './core/utils/chart-interaction';
export type {PointMarkerOptions} from './core/types/chart/marker';
export {CHART_ERROR_CODE, ChartError} from './libs';
export {
    DEFAULT_DATALABELS_STYLE,
    DEFAULT_HOVER_STATE,
    DEFAULT_INACTIVE_STATE,
    SymbolType,
} from './core/constants';
export {DEFAULT_DATALABELS_PADDING} from './core/series/constants';
export {getDomainPoints} from './core/series/domain-points';
export {prepareLegendSymbol} from './core/series/utils';
export {
    DEFAULT_BAR_BAND_PADDING,
    DEFAULT_BAR_PADDING,
    DEFAULT_BAR_MAX_WIDTH,
    MIN_BAR_GAP,
} from './core/shapes/bar-constants';
export {getBarBandContentSize, getBarWidth} from './core/shapes/bar-width';
export {validateBarPadding, validateBarMaxWidth} from './plugins/bar-sizing';
export {renderDataLabels} from './core/shapes/data-labels';
export {resolveSeriesHoverState} from './core/shapes/hover-state';
export {getDefaultValueFormat, getTooltipColorSymbol} from './core/tooltip/utils';
export {getFormattedValue, resolveValueFormatLang} from './core/utils/format';
export {getUniqId} from './core/utils/misc';
export {getRectDistance, getDistanceToStrokedSegment} from './core/utils/geometry';
export {calculateNumericProperty, parseNonNegativeSize} from './core/utils/math';
export {getSymbol, getSymbolBounds, getDistanceToSymbol} from './core/utils/symbol';
export {createLabelMeasurer} from './core/utils/text';
export {
    validateBoolean,
    validateObject,
    validateString,
    validateValueFormat,
} from './core/validation/helpers';
