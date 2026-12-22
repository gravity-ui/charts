import type {HtmlItem, LabelData} from '../../types';
import type {SymbolType} from '../constants';
import type {AnnotationAnchor} from '../series/types';
import type {GradientBBox, GradientCoords} from '../utils/gradient';

/** SVG label data without a required series reference. */
export type SvgLabel = Omit<LabelData, 'series'>;

/**
 * Shared label coordinates and dimensions.
 * SVG coordinates may use a text anchor and baseline instead of the top-left corner.
 */
export interface LabelRect {
    x: number;
    y: number;
    size: {width: number; height: number};
}

/** Optional handle for plugins that update a portal label during interaction. */
export interface HtmlLabel extends HtmlItem {
    elementRef?: {current: HTMLDivElement | null};
}

export interface ShapeLabels {
    svgLabels?: SvgLabel[];
    htmlLabels: HtmlItem[];
}

export interface MarkerItem {
    /** Mounted wrapper of a permanent marker in the separate marker layer. */
    element?: SVGGElement;
    cx: number;
    cy: number;
    radius: number;
    symbolType: `${SymbolType}`;
    fill: string;
    stroke: string;
    strokeWidth: number;
    opacity: number;
    active: boolean;
    clipped: boolean;
    halo?: {radius: number; opacity: number};
    series: {id: string};
    data: unknown;
}

export interface HoveredShapeData {
    data: unknown;
    series?: {id?: string};
    x?: number;
    y1?: number;
}

export interface SeriesShapeData {
    htmlLabels: HtmlLabel[];
    markers: MarkerItem[];
    annotations: AnnotationAnchor[];
    getHoverMarkers(hoveredData: HoveredShapeData[]): MarkerItem[];
}

export interface SeriesShapeGroup<TShape extends object> extends SeriesShapeData {
    shapes: TShape[];
}

/** Paint geometry used by line, area and area-range shapes. */
export interface GradientShapeData {
    /** `undefined` recomputes from points; `null` means no drawable gradient. */
    gradientBBox?: GradientBBox | null;
    /** `undefined` recomputes from points; `null` means no drawable gradient. */
    fillGradientBBox?: GradientBBox | null;
    /** `undefined` uses the local bounding box; `null` suppresses the paint. */
    gradientCoords?: GradientCoords | null;
    /** `undefined` uses the local bounding box; `null` suppresses the paint. */
    fillGradientCoords?: GradientCoords | null;
}

/** Prepared shapes grouped by their owning plugin, in selection order. */
export type ShapesBySeriesType = ReadonlyMap<string, readonly object[]>;
