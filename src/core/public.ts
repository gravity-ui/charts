/** Public core API for external series. No plugin registration side effects. */
export {addKeysets} from './i18n';
export type {ComponentKeyset} from './i18n';
export {localizedTooltipRows} from './tooltip/localized-rows';
export {defineSeriesPlugin} from './series/external';
export type {DefinedPlugin} from './series/external';
export type {
    SeriesPlugin,
    SeriesPluginTypes,
    PrepareShapeDataArgs,
    RenderShapesArgs,
    ValidateSeriesArgs,
    TooltipRowDef,
} from './series/plugin';
export type {BasePreparedSeries} from './series/types';
export type {SeriesShapeData, SvgLabel} from './shapes/types';
export type {InteractionElement} from './utils/chart-interaction';
export type {PointMarkerOptions} from './types/chart/marker';
export {CHART_ERROR_CODE, ChartError} from '../libs';
export {
    DEFAULT_DATALABELS_STYLE,
    DEFAULT_HOVER_STATE,
    DEFAULT_INACTIVE_STATE,
    SymbolType,
} from './constants';
export {DEFAULT_DATALABELS_PADDING} from './series/constants';
export {getDomainPoints} from './series/domain-points';
export {prepareLegendSymbol} from './series/utils';
export {
    DEFAULT_BAR_BAND_PADDING,
    DEFAULT_BAR_PADDING,
    DEFAULT_BAR_MAX_WIDTH,
} from './shapes/bar-constants';
export {getBarBandContentSize, getStrokedBarLayout} from './shapes/bar-width';
export {validateBarPadding, validateBarMaxWidth} from './validation/validate-bar-sizing';
export {renderDataLabels} from './shapes/data-labels';
export {resolveSeriesHoverState} from './shapes/hover-state';
export {getDefaultValueFormat, getTooltipColorSymbol} from './tooltip/utils';
export {getFormattedValue, resolveValueFormatLang} from './utils/format';
export {isSeriesOfType} from './utils/series-type-guards';
export {getUniqId} from './utils/misc';
export {getRectDistance, getDistanceToStrokedSegment} from './utils/geometry';
export {calculateNumericProperty, parseNonNegativeSize} from './utils/math';
export {getSymbol, getSymbolBounds, getDistanceToSymbol} from './utils/symbol';
export {getLayerLabelRects, isLabelsOverlapping} from './utils/labels';
export {createLabelMeasurer} from './utils/text';
export {
    validateBoolean,
    validateObject,
    validateSeriesLegend,
    validateString,
    validateTextStyle,
    validateValueFormat,
} from './validation/helpers';
