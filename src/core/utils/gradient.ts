import {color as parseColor} from 'd3-color';
import {interpolateRgb} from 'd3-interpolate';
import {select} from 'd3-selection';

import type {GradientStop, LinearGradient} from '~core/types';

import {getUniqId} from './misc';

export const DEFAULT_GRADIENT_ANGLE = 180;
const TRIGONOMETRIC_EPSILON = Number.EPSILON;

export interface GradientBBox {
    xMin: number;
    xMax: number;
    yMin: number;
    yMax: number;
}

export interface GradientCoords {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
}

interface GradientPoint {
    hiddenInLine?: boolean;
    x: number | null;
    y: number | null;
}

interface GradientFillPoint extends GradientPoint {
    color?: string;
    fill?: string;
}

export interface GradientPaintOptions {
    bbox: GradientBBox | null;
    coords?: GradientCoords | null;
    fallbackColor: string;
    gradient?: LinearGradient;
    id: string;
}

/** Returns the bounding box of points that participate in a rendered path. */
export function getGradientBBox(
    points: GradientPoint[],
    includeHiddenPoints = false,
): GradientBBox | null {
    let bbox: GradientBBox | null = null;
    for (const point of points) {
        if (
            point.x === null ||
            point.y === null ||
            (point.hiddenInLine && !includeHiddenPoints) ||
            !Number.isFinite(point.x) ||
            !Number.isFinite(point.y)
        ) {
            continue;
        }
        if (bbox) {
            bbox.xMin = Math.min(bbox.xMin, point.x);
            bbox.xMax = Math.max(bbox.xMax, point.x);
            bbox.yMin = Math.min(bbox.yMin, point.y);
            bbox.yMax = Math.max(bbox.yMax, point.y);
        } else {
            bbox = {xMin: point.x, xMax: point.x, yMin: point.y, yMax: point.y};
        }
    }
    return bbox;
}

/**
 * Converts a CSS gradient angle (0=bottom-to-top, 90=left-to-right) and a
 * bounding box to SVG linearGradient x1/y1/x2/y2 for gradientUnits="userSpaceOnUse".
 * The gradient line is sized to cover the full bounding box in the given direction.
 */
export function gradientAngleToCoords(angle: number, bbox: GradientBBox): GradientCoords {
    const normalizedAngle = ((angle % 360) + 360) % 360;
    const rad = (normalizedAngle * Math.PI) / 180;
    const rawSin = Math.sin(rad);
    const rawCos = Math.cos(rad);
    const sin = Math.abs(rawSin) < TRIGONOMETRIC_EPSILON ? 0 : rawSin;
    const cos = Math.abs(rawCos) < TRIGONOMETRIC_EPSILON ? 0 : rawCos;

    const cx = (bbox.xMin + bbox.xMax) / 2;
    const cy = (bbox.yMin + bbox.yMax) / 2;
    const hw = (bbox.xMax - bbox.xMin) / 2;
    const hh = (bbox.yMax - bbox.yMin) / 2;
    const hl = Math.abs(hw * sin) + Math.abs(hh * cos);

    return {
        x1: cx - sin * hl,
        y1: cy + cos * hl,
        x2: cx + sin * hl,
        y2: cy - cos * hl,
    };
}

export function getGradientT(px: number, py: number, coords: GradientCoords): number {
    const dx = coords.x2 - coords.x1;
    const dy = coords.y2 - coords.y1;
    const len2 = dx * dx + dy * dy;

    if (len2 === 0) {
        // SVG renders a degenerate linear gradient using the last stop color.
        return 1;
    }

    return Math.max(0, Math.min(1, ((px - coords.x1) * dx + (py - coords.y1) * dy) / len2));
}

function interpolateGradientColor(t: number, sortedStops: GradientStop[]): string {
    if (t < sortedStops[0].offset) {
        return sortedStops[0].color;
    }

    let loIndex = -1;
    for (let i = 0; i < sortedStops.length; i++) {
        if (sortedStops[i].offset > t) {
            break;
        }
        loIndex = i;
    }

    if (loIndex === sortedStops.length - 1 || sortedStops[loIndex].offset === t) {
        return sortedStops[loIndex].color;
    }

    const lo = sortedStops[loIndex];
    const hi = sortedStops[loIndex + 1];
    return interpolateRgb(lo.color, hi.color)((t - lo.offset) / (hi.offset - lo.offset));
}

function sortGradientStops(stops: GradientStop[]): GradientStop[] {
    return [...stops].sort((a, b) => a.offset - b.offset);
}

/** Checks whether a value is a linear-gradient config. */
export function isLinearGradient(color: unknown): color is LinearGradient {
    return (
        typeof color === 'object' &&
        color !== null &&
        !Array.isArray(color) &&
        'type' in color &&
        color.type === 'linear-gradient'
    );
}

/** Returns the color at the middle (t = 0.5) of the gradient. */
export function getGradientMidColor(gradient: LinearGradient): string {
    return interpolateGradientColor(0.5, sortGradientStops(gradient.stops));
}

function parseGradientStopColor(value: string) {
    const color = parseColor(value);
    if (!color || color.opacity > 0) {
        return color;
    }

    // d3 discards channels at zero alpha, but SVG interpolates them independently of opacity.
    const trimmed = value.trim();
    const opaque = trimmed.startsWith('#')
        ? trimmed.slice(0, trimmed.length === 5 ? 4 : 7)
        : trimmed.replace(/,[^,]+\)$/, ', 1)');

    return parseColor(opaque)?.copy({opacity: 0}) ?? color;
}

/** Returns a copy of the gradient with every valid stop color brightened. */
export function getBrighterGradient(gradient: LinearGradient, brightness?: number): LinearGradient {
    return {
        ...gradient,
        stops: gradient.stops.map((stop) => ({
            ...stop,
            color:
                parseGradientStopColor(stop.color)?.brighter(brightness).toString() ?? stop.color,
        })),
    };
}

/** Returns the solid color for a point at pixel position (px, py) based on the gradient. */
export function getGradientColorAtPoint(
    px: number,
    py: number,
    gradient: LinearGradient,
    bbox: GradientBBox,
): string {
    return createGradientColorResolver(gradient, bbox)(px, py);
}

/** Creates a point color resolver with precomputed coordinates and sorted stops. */
export function createGradientColorResolver(
    gradient: LinearGradient,
    bbox: GradientBBox,
    coords = gradientAngleToCoords(gradient.angle ?? DEFAULT_GRADIENT_ANGLE, bbox),
): (px: number, py: number) => string {
    const sortedStops = sortGradientStops(gradient.stops);

    return (px, py) => {
        const t = getGradientT(px, py, coords);
        return interpolateGradientColor(t, sortedStops);
    };
}

/** Resolves gradient fills for points without an explicit color. */
export function setGradientPointFills(
    points: GradientFillPoint[],
    gradient?: LinearGradient,
    coords?: GradientCoords | null,
    bbox?: GradientBBox | null,
): void {
    if (!gradient || coords === null) {
        return;
    }
    const resolvedBBox = bbox === undefined ? getGradientBBox(points) : bbox;
    if (!resolvedBBox) {
        return;
    }

    const getGradientColor = createGradientColorResolver(gradient, resolvedBBox, coords);
    for (const point of points) {
        if (point.color === undefined && point.x !== null && point.y !== null) {
            point.fill = getGradientColor(point.x, point.y);
        }
    }
}

function getUniqueGradientId(container: SVGGElement, preferredId: string): string {
    const document = container.ownerDocument;
    let id = preferredId;

    while (document.getElementById(id)) {
        id = `${preferredId}-${getUniqId()}`;
    }

    return id;
}

/**
 * Creates a <linearGradient> def in the container's <defs> and returns its id.
 * Uses gradientUnits="userSpaceOnUse" with coordinates derived from the bbox and angle.
 */
function createGradientDef(
    container: SVGGElement,
    gradient: LinearGradient,
    bbox: GradientBBox,
    preferredId: string,
    coords = gradientAngleToCoords(gradient.angle ?? DEFAULT_GRADIENT_ANGLE, bbox),
): string {
    if (!container.ownerSVGElement) {
        return '';
    }
    const containerSelection = select(container);
    let defs = containerSelection.select<SVGDefsElement>('defs.gradients');
    if (defs.empty()) {
        defs = containerSelection.append('defs').attr('class', 'gradients');
    }
    const id = getUniqueGradientId(container, preferredId);
    const grad = defs
        .append('linearGradient')
        .attr('id', id)
        .attr('gradientUnits', 'userSpaceOnUse')
        .attr('x1', coords.x1)
        .attr('y1', coords.y1)
        .attr('x2', coords.x2)
        .attr('y2', coords.y2);
    for (const stop of gradient.stops) {
        grad.append('stop').attr('offset', stop.offset).attr('stop-color', stop.color);
    }
    return id;
}

/** Creates a per-render resolver that reuses gradient definitions by paint id. */
export function createGradientPaintResolver(container: SVGGElement) {
    const ids = new Map<string, string>();

    return ({
        bbox,
        coords,
        fallbackColor,
        gradient,
        id: preferredId,
    }: GradientPaintOptions): string => {
        if (!gradient || !bbox || coords === null) {
            return fallbackColor;
        }

        let id = ids.get(preferredId);
        if (!id) {
            id = createGradientDef(container, gradient, bbox, preferredId, coords);
            if (id) {
                ids.set(preferredId, id);
            }
        }

        return id ? `url(#${id})` : fallbackColor;
    };
}

/** Whether prepared series paints contain a gradient. */
export function hasGradient(series: object) {
    return (
        ('gradient' in series && Boolean(series.gradient)) ||
        ('fillGradient' in series && Boolean(series.fillGradient))
    );
}
