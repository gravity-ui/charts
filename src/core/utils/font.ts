import type {BaseTextStyle} from '../../types';

const SVG_NS = 'http://www.w3.org/2000/svg';

interface ResolvedFont {
    fontFamily: string;
    fontSize: string;
    fontWeight: string;
}

export type FontResolver = (style?: BaseTextStyle) => ResolvedFont;

/** Resolve relative sizes and CSS variables once per font during a chart layout pass. */
export function createFontResolver({svg}: {svg: SVGSVGElement | null}): FontResolver | undefined {
    if (!svg) {
        return undefined;
    }

    const fonts = new Map<string, ResolvedFont>();

    return (style) => {
        const key = JSON.stringify([style?.fontSize, style?.fontWeight]);
        const cached = fonts.get(key);
        if (cached) {
            return cached;
        }

        const text = svg.ownerDocument.createElementNS(SVG_NS, 'text');
        text.style.fontSize = style?.fontSize ?? '';
        text.style.fontWeight = String(style?.fontWeight ?? '');
        text.style.visibility = 'hidden';
        svg.appendChild(text);

        try {
            const {fontFamily, fontSize, fontWeight} = window.getComputedStyle(text);
            const font = {fontFamily, fontSize, fontWeight};
            fonts.set(key, font);
            return font;
        } finally {
            text.remove();
        }
    };
}
