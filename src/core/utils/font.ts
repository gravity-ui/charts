import type {BaseTextStyle} from '../../types';
import {block, getSeriesLabelClassName} from '../../utils/cn';

const SVG_NS = 'http://www.w3.org/2000/svg';

interface ResolvedFont {
    fontFamily: string;
    fontSize: string;
    fontWeight: string;
}

export interface SvgTextScope {
    /** SVG ancestor classes, outermost first. A null entry represents a plain <g>. */
    groups?: readonly (string | null)[];
    textClass?: string;
}

export type FontResolver = (style?: BaseTextStyle, scope?: SvgTextScope) => ResolvedFont;

/** Cache computed font properties for one layout pass. The real text may not be mounted yet. */
export function createFontResolver(
    root: SVGElement,
    parentGroups: readonly string[] = [],
): FontResolver {
    const fonts = new Map<string, ResolvedFont>();

    return (style, {groups = [], textClass = ''} = {}) => {
        const key = JSON.stringify([groups, textClass, style?.fontSize, style?.fontWeight]);
        const cached = fonts.get(key);
        if (cached) return cached;

        const doc = root.ownerDocument;
        const text = doc.createElementNS(SVG_NS, 'text');
        text.setAttribute('class', textClass);
        text.style.fontSize = style?.fontSize ?? '';
        text.style.fontWeight = String(style?.fontWeight ?? '');

        let probe: SVGElement = text;
        for (const className of [...parentGroups, ...groups].reverse()) {
            const group = doc.createElementNS(SVG_NS, 'g');
            if (className !== null) group.setAttribute('class', className);
            group.appendChild(probe);
            probe = group;
        }
        probe.style.visibility = 'hidden';
        root.appendChild(probe);
        try {
            const {fontFamily, fontSize, fontWeight} = window.getComputedStyle(text);
            const font = {fontFamily, fontSize, fontWeight};
            fonts.set(key, font);
            return font;
        } finally {
            probe.remove();
        }
    };
}

/** Mirror the label group in SeriesShapes and the text classes in renderDataLabels. */
export function createSeriesLabelFontResolver(
    resolveFont: FontResolver | undefined,
    seriesType: string,
): FontResolver | undefined {
    if (!resolveFont) return undefined;
    const seriesClass = block(seriesType);
    return (style, {groups = [], textClass = seriesClass('label')} = {}) =>
        resolveFont(style, {
            groups: [seriesClass('labels'), ...groups],
            textClass: getSeriesLabelClassName(textClass),
        });
}
