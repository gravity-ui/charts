import type {Selection} from 'd3-selection';
import {select} from 'd3-selection';

import type {BaseTextStyle, MeaningfulAny} from '../../types';
import {block} from '../../utils/cn';
import type {CSSProperties} from '../types/css';

import type {FontResolver} from './font';

const b = block('chart');

/**
 * Approximate ratio of descenders relative to the full font em height.
 * Based on the Chromium hanging baseline algorithm where hanging offset ≈ ascent × 0.2.
 * This means ascent ≈ 80% of em height, descenders ≈ 20%.
 * @see https://source.chromium.org/chromium/chromium/src/+/main:third_party/blink/renderer/core/html/canvas/text_metrics.cc;l=32
 */
export const DESCENDER_RATIO = 0.2;

export function handleOverflowingText(
    tSpan: SVGTSpanElement | null,
    maxWidth: number,
    textWidth?: number,
) {
    if (!tSpan) {
        return;
    }

    const svg = tSpan.closest('svg');
    if (!svg) {
        return;
    }

    let text = tSpan.textContent || '';
    // We believe that if the text goes beyond the boundaries of less than a pixel, it's not a big deal.
    // Math.floor helps to solve the problem with the difference in rounding when comparing textLength with maxWidth.
    let textLength = textWidth ?? Math.floor(tSpan.getBoundingClientRect()?.width || 0);

    if (textLength < maxWidth) {
        return;
    }

    const textNode = tSpan.closest('text');
    const angle =
        Array.from(textNode?.transform.baseVal || []).find((item) => item.angle)?.angle || 0;

    if (angle) {
        const revertRotation = svg.createSVGTransform();
        revertRotation.setRotate(-angle, 0, 0);
        textNode?.transform.baseVal.appendItem(revertRotation);
    }

    while (textLength > maxWidth && text.length > 1) {
        text = text.slice(0, -1);
        tSpan.textContent = text + '…';
        textLength = tSpan.getBoundingClientRect()?.width || 0;
    }

    if (textLength > maxWidth) {
        tSpan.textContent = '';
    }

    if (angle) {
        textNode?.transform.baseVal.removeItem(textNode?.transform.baseVal.length - 1);
    }
}

export function setEllipsisForOverflowText<T>(
    selection: Selection<SVGTextElement, T, null, unknown>,
    maxWidth: number,
    textWidth?: number,
) {
    const originalTextWidth =
        textWidth ?? Math.floor(selection.node()?.getBoundingClientRect()?.width || 0);
    if (originalTextWidth <= maxWidth) {
        return;
    }

    const text = selection.text();
    selection.text(null).append('title').text(text);
    const tSpan = selection.append('tspan').text(text).style('dominant-baseline', 'inherit');
    handleOverflowingText(tSpan.node(), maxWidth, originalTextWidth);
}

export function setEllipsisForOverflowTexts<T>(
    selection: Selection<SVGTextElement, T, MeaningfulAny, unknown>,
    maxWidth: ((datum: T) => number) | number,
    currentWidth?: (datum: T) => number,
) {
    selection.each(function (datum) {
        const textSelection = select(this);
        const textMaxWidth = typeof maxWidth === 'function' ? maxWidth(datum) : maxWidth;
        const textWidth = currentWidth
            ? currentWidth(datum)
            : Math.floor(textSelection.node()?.getBoundingClientRect()?.width || 0);
        setEllipsisForOverflowText(textSelection, textMaxWidth, textWidth);
    });
}

function renderLabels(
    selection: Selection<SVGSVGElement, unknown, null, undefined>,
    {
        labels,
        style = {},
        attrs = {},
    }: {
        labels: string[];
        style?: Partial<BaseTextStyle>;
        attrs?: Record<string, string>;
    },
) {
    const text = selection.append('g').append('text');

    text.style('font-size', style.fontSize || '');
    text.style('font-weight', style.fontWeight || '');

    Object.entries(attrs).forEach(([name, value]) => {
        text.attr(name, value);
    });

    text.selectAll('tspan')
        .data(labels)
        .enter()
        .append('tspan')
        .attr('x', 0)
        .attr('dy', 0)
        .html((d) => d);

    return text;
}

function createHiddenLabelContainer() {
    return select(document.body)
        .append('div')
        .style('visibility', 'hidden')
        .style('position', 'absolute')
        .style('top', '-200vw')
        .style('left', '-200vwx')
        .style('width', '100vw')
        .style('height', '100vh');
}

function appendHtmlLabel(
    container: ReturnType<typeof createHiddenLabelContainer>,
    style?: BaseTextStyle & CSSProperties,
) {
    return container
        .append('div')
        .style('position', 'absolute')
        .style('display', 'inline-block')
        .style('font-size', style?.fontSize ?? '')
        .style('font-weight', style?.fontWeight ?? '')
        .style('max-width', style?.maxWidth ?? '')
        .style('max-height', style?.maxHeight ?? '')
        .style('white-space', style?.whiteSpace ?? '')
        .node();
}

// since we don't know in advance the font that will be used for the text,
// we need to wait for it and only then we can count all the sizes.
export async function getLabelsSize({
    labels,
    style,
    rotation,
    html,
}: {
    labels: string[];
    style?: BaseTextStyle & CSSProperties;
    rotation?: number;
    html?: boolean;
}) {
    if (!labels.filter(Boolean).length) {
        return {maxHeight: 0, maxWidth: 0};
    }

    const container = createHiddenLabelContainer();
    const result = {maxHeight: 0, maxWidth: 0};

    if (html) {
        const labelWrapper = appendHtmlLabel(container, style);

        let height = 0;
        let width = 0;

        for (let i = 0; i < labels.length; i++) {
            const l = labels[i];
            if (labelWrapper) {
                labelWrapper.innerHTML = l;
            }

            await document.fonts.ready;

            const rect = labelWrapper?.getBoundingClientRect();

            width = Math.max(width, rect?.width ?? 0);
            height = Math.max(height, rect?.height ?? 0);
        }

        result.maxWidth = width;
        result.maxHeight = height;
    } else {
        const svg = container.append('svg');
        const textSelection = renderLabels(svg, {labels, style});
        if (rotation) {
            textSelection
                .attr('text-anchor', rotation > 0 ? 'start' : 'end')
                .style('transform', `rotate(${rotation}deg)`);
        }

        await document.fonts.ready;
        const rect = (svg.select('g').node() as Element)?.getBoundingClientRect();
        result.maxWidth = rect?.width ?? 0;
        result.maxHeight = rect?.height ?? 0;
    }

    container.remove();

    return result;
}

export type TextRow = {text: string; y: number};

export async function wrapText(args: {
    text: string;
    style?: BaseTextStyle;
    width: number;
    getTextSize?: ReturnType<typeof getTextSizeFn>;
}): Promise<TextRow[]> {
    const {text, style, width, getTextSize = getTextSizeFn({style})} = args;

    const height = (await getTextSize(text)).height;
    // @ts-ignore
    const segmenter = new Intl.Segmenter([], {granularity: 'word'});
    const segments = Array.from(segmenter.segment(text));

    const acc: TextRow[] = [];
    for (let i = 0; i < segments.length; i++) {
        const s = segments[i];
        const item = s as {isWordLike: boolean; segment: string};
        if (!acc.length) {
            acc.push({
                text: '',
                y: acc.length * height,
            });
        }

        let lastRow = acc[acc.length - 1];

        if (item.isWordLike && (await getTextSize(lastRow.text + item.segment)).width > width) {
            lastRow = {
                text: '',
                y: acc.length * height,
            };
            acc.push(lastRow);
        }

        lastRow.text += item.segment;
    }

    return acc;
}

/** Wrap hard breaks and long tokens, truncating the final row when the row limit is exceeded. */
export async function wrapTextWithEllipsis(args: {
    text: string;
    width: number;
    maxRowCount: number;
    onTruncate?: () => void;
    getTextWidth: (text: string) => Promise<number>;
}) {
    const {text, width, maxRowCount, getTextWidth} = args;
    if (width <= 0 || maxRowCount <= 0) {
        if (text.trim()) args.onTruncate?.();
        return [];
    }

    const rows: string[] = [];
    const paragraphs = text.split(/\r\n|\r|\n/);
    while (paragraphs.length > 1 && paragraphs[paragraphs.length - 1].trim() === '') {
        paragraphs.pop();
    }
    for (const paragraph of paragraphs) {
        let row = '';
        for (const token of paragraph.match(/\S+\s*/gu) ?? []) {
            if (row && (await getTextWidth(row + token.trimEnd())) > width) {
                rows.push(row.trimEnd());
                row = '';
            }
            const trailingWhitespace = token.slice(token.trimEnd().length);
            let remaining = token.trimEnd();
            while ((await getTextWidth(remaining)) > width) {
                const characters = Array.from(remaining);
                let low = 0;
                let high = characters.length;
                while (low < high) {
                    const mid = Math.ceil((low + high) / 2);
                    if ((await getTextWidth(characters.slice(0, mid).join(''))) <= width) {
                        low = mid;
                    } else {
                        high = mid - 1;
                    }
                }
                // A glyph wider than the entire label cannot be displayed.
                if (low === 0) args.onTruncate?.();
                rows.push(characters.slice(0, low).join(''));
                remaining = characters.slice(Math.max(1, low)).join('');
                if (rows.length > maxRowCount) {
                    break;
                }
            }
            row += remaining + trailingWhitespace;
            if (rows.length > maxRowCount) {
                break;
            }
        }
        rows.push(row.trimEnd());
        if (rows.length > maxRowCount) {
            break;
        }
    }

    if (rows.length > maxRowCount) {
        args.onTruncate?.();
        rows.length = maxRowCount;
        rows[maxRowCount - 1] = await getTextWithElipsis({
            text: rows[maxRowCount - 1] + '…',
            maxWidth: width,
            getTextWidth,
        });
    }
    return rows;
}

export async function getMultilineTextInfo(args: {
    text: string;
    getTextSize: ReturnType<typeof getTextSizeFn>;
}): Promise<{
    lines: string[];
    width: number;
    height: number;
    lineHeight: number;
    hangingOffset: number;
}> {
    const {text, getTextSize} = args;
    const lines = text.split('\n');
    // A trailing line break leaves a row that is rendered as an empty <tspan>, so it must not
    // contribute to the measured bounds: it shifts centered labels up and can make a fitting
    // label look oversized to collision checks. Drop the row so that the measured bounds and
    // the rendered rows stay the same list, as wrapTextWithEllipsis does. Blank lines between
    // visible lines are kept, because they are intentional spacing.
    while (lines.length > 1 && lines[lines.length - 1].trim() === '') {
        lines.pop();
    }
    const measurements = await Promise.all(lines.map((l) => getTextSize(l)));
    const lineHeight = measurements[0]?.height ?? 0;

    return {
        lines,
        width: Math.max(...measurements.map((m) => m.width)),
        height: lines.length * lineHeight,
        lineHeight,
        hangingOffset: measurements[0]?.hangingOffset ?? 0,
    };
}

let entityDecoder: HTMLDivElement | undefined;

export function decodeHtmlEntities(text: string) {
    if (!text.includes('&')) {
        return text;
    }
    entityDecoder ??= document.createElement('div');
    // Escape tag delimiters so only entities are decoded, never label markup.
    entityDecoder.innerHTML = text.replace(/</g, '&lt;');
    const result = entityDecoder.textContent ?? '';
    entityDecoder.textContent = '';
    return result;
}

const entityMap = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
    '/': '&#x2F;',
    '`': '&#x60;',
    '=': '&#x3D;',
};

function unescapeHtml(str: string) {
    return Object.entries(entityMap).reduce((result, [key, value]) => {
        return result.replace(value, key);
    }, str);
}

interface TextMeasurement {
    width: number;
    height: number;
    hangingOffset: number;
    /** Single-line ink bounds; custom or multiline measurements may omit them. */
    inkBounds?: {x: number; width: number};
}

interface TextSizeOptions {
    style?: BaseTextStyle;
    decodeEntities?: boolean;
    resolveFont?: FontResolver;
}

function createCanvasFontGetter({style, resolveFont}: TextSizeOptions) {
    if (resolveFont) {
        const {fontWeight, fontSize, fontFamily} = resolveFont(style);
        const font = `${fontWeight} ${fontSize} ${fontFamily}`;
        return () => font;
    }

    // Consumers outside the SVG label layout still read CSS variables at measurement time.
    const element = document.getElementsByClassName(b())[0] ?? document.body;
    const computedStyle = window.getComputedStyle(element, null);
    const defaultFontFamily = computedStyle.getPropertyValue('font-family');
    const defaultFontSize = computedStyle.getPropertyValue('font-size');
    const defaultFontWeight = computedStyle.getPropertyValue('font-weight');

    const resolveCSSVar = (value: string) => {
        const match = value.match(/^var\(\s*([\w-]+)/);
        if (match) {
            return computedStyle.getPropertyValue(match[1]).trim() || value;
        }
        return value;
    };

    return () => {
        const fontWeight = style?.fontWeight
            ? resolveCSSVar(String(style.fontWeight))
            : defaultFontWeight;
        const fontSize = style?.fontSize ? resolveCSSVar(style.fontSize) : defaultFontSize;
        return `${fontWeight} ${fontSize} ${defaultFontFamily}`;
    };
}

let measureCanvas: HTMLCanvasElement | null = null;
function getCanvasTextSize(options: TextSizeOptions) {
    const {decodeEntities = true} = options;
    const canvas = measureCanvas || (measureCanvas = document.createElement('canvas'));
    const context = canvas.getContext('2d');
    if (!context) {
        throw new Error("Couldn't get canvas context");
    }

    const getFont = createCanvasFontGetter(options);
    return (str: string): TextMeasurement => {
        context.font = getFont();
        const textMetric = context.measureText(decodeEntities ? unescapeHtml(str) : str);

        // we calculate hanging based on an approximate algorithm from chromium
        // https://source.chromium.org/chromium/chromium/src/+/main:third_party/blink/renderer/core/html/canvas/text_metrics.cc;l=32;drc=7cf6ac3dd6dca800fbc0d28e80a7732d4ea90340?q=member_hanging_&ss=chromium%2Fchromium%2Fsrc
        // it would be possible to use native, but the browsers are not working in harmony right now
        return {
            width: textMetric.width,
            // Ink bounds exclude the glyph's side bearings, unlike the advance width.
            inkBounds: {
                x: -textMetric.actualBoundingBoxLeft,
                width: textMetric.actualBoundingBoxLeft + textMetric.actualBoundingBoxRight,
            },
            height: textMetric.fontBoundingBoxDescent + textMetric.fontBoundingBoxAscent,
            hangingOffset: textMetric.fontBoundingBoxAscent * DESCENDER_RATIO,
        };
    };
}

export function getTextSizeFn(args: TextSizeOptions) {
    let measure = args.resolveFont ? undefined : getCanvasTextSize(args);
    return async (text: string) => {
        measure ??= getCanvasTextSize(args);
        await document.fonts.ready;
        const size = measure(text);

        // The first glyph can trigger a web font download after the initial ready check.
        if (args.resolveFont && document.fonts.status === 'loading') {
            await document.fonts.ready;
            return measure(text);
        }

        return size;
    };
}

/** Reuse one measuring element and one measurement per distinct label during a layout pass. */
export function createLayoutLabelMeasurer({
    style,
    html,
    resolveFont,
}: {
    style: BaseTextStyle;
    html: boolean;
    resolveFont?: FontResolver;
}) {
    const sizes = new Map<string, TextMeasurement>();
    const container = html ? createHiddenLabelContainer() : undefined;
    const label = container ? appendHtmlLabel(container, style) : undefined;
    const measureSvg = html
        ? undefined
        : getCanvasTextSize({style, resolveFont, decodeEntities: false});

    return {
        measure(content: string): TextMeasurement {
            const cached = sizes.get(content);
            if (cached) return cached;

            let size: TextMeasurement;
            if (label) {
                label.innerHTML = content;
                const {width, height} = label.getBoundingClientRect();
                size = {width, height, hangingOffset: 0};
            } else {
                size = measureSvg?.(decodeHtmlEntities(content)) ?? {
                    width: 0,
                    height: 0,
                    hangingOffset: 0,
                };
            }
            sizes.set(content, size);
            return size;
        },
        dispose() {
            container?.remove();
        },
    };
}

/** Cache text measurements by style and content for one preparation pass. */
export function createLabelMeasurer({resolveFont}: {resolveFont?: FontResolver} = {}) {
    const caches = {
        svg: new Map<BaseTextStyle, Map<string, Promise<TextMeasurement>>>(),
        html: new Map<BaseTextStyle, Map<string, Promise<TextMeasurement>>>(),
    };
    const svgMeasurers = new Map<BaseTextStyle, ReturnType<typeof getTextSizeFn>>();
    return (content: string, style: BaseTextStyle, html: boolean): Promise<TextMeasurement> => {
        const cache = html ? caches.html : caches.svg;
        let sizes = cache.get(style);
        if (!sizes) {
            sizes = new Map();
            cache.set(style, sizes);
        }
        let size = sizes.get(content);
        if (!size) {
            if (html) {
                size = getLabelsSize({labels: [content], style, html}).then(
                    ({maxWidth, maxHeight}) => ({
                        width: maxWidth,
                        height: maxHeight,
                        hangingOffset: 0,
                    }),
                );
            } else {
                let measure = svgMeasurers.get(style);
                if (!measure) {
                    measure = getTextSizeFn({style, resolveFont, decodeEntities: false});
                    svgMeasurers.set(style, measure);
                }
                size = measure(decodeHtmlEntities(content));
            }
            sizes.set(content, size);
        }
        return size;
    };
}

// We ignore an inaccuracy of less than a pixel.
// To do this, we round the font size down when comparing it, and the size of the allowed space up.
export async function getTextWithElipsis({
    text: originalText,
    getTextWidth,
    maxWidth,
}: {
    text: string;
    getTextWidth: (s: string) => number | Promise<number>;
    maxWidth: number;
}) {
    const textWidth = Math.floor(await getTextWidth(originalText));
    const textMaxWidth = Math.ceil(maxWidth);

    if (textWidth <= textMaxWidth) {
        return originalText;
    }

    let low = 0;
    let high = originalText.length;

    while (low < high) {
        const mid = Math.floor((low + high + 1) / 2);
        const candidate = originalText.slice(0, mid) + '…';
        const candidateWidth = Math.floor(await getTextWidth(candidate));

        if (candidateWidth <= textMaxWidth) {
            low = mid;
        } else {
            high = mid - 1;
        }
    }

    return low > 0 ? originalText.slice(0, low) + '…' : '';
}

export function getReadableText(html: string) {
    const template = document.createElement('template');
    template.innerHTML = html;
    template.content.querySelectorAll('script, style, template').forEach((node) => node.remove());
    template.content.querySelectorAll('br, p, div, li').forEach((node) => {
        node.before(' ');
        node.after(' ');
    });
    return (template.content.textContent ?? '').replace(/\s+/g, ' ').trim();
}
