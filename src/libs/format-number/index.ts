import {FORMAT_UNITS_NUMBERS} from './presets';
import type {
    FormatI18nString,
    FormatNumberOptions,
    FormatOptions,
    FormatUnitScale,
    FormatUnitScaleEntry,
} from './types';

export const MAX_NUMBER_FORMAT_PRECISION = 20;

/** Language used when format options have no `lang`. */
export const DEFAULT_LANG = 'ru';

function getUnitRate(value: number, exponent: number, unitCount: number) {
    let resultUnitRate = 1;
    while (
        Math.abs(value / Math.pow(exponent, resultUnitRate)) >= 1 &&
        resultUnitRate < unitCount
    ) {
        resultUnitRate++;
    }

    return resultUnitRate - 1;
}

const formatScaledNumber = (
    value: number,
    options: Pick<FormatOptions, 'precision' | 'showRankDelimiter' | 'lang'>,
): string => {
    const {precision, showRankDelimiter = true, lang} = options;

    let result: number = value;

    if (typeof precision === 'number') {
        result = Number(result.toFixed(precision));
    } else if (precision === 'auto' && result % 1 !== 0) {
        result = Number(result.toFixed(Math.abs(result) > 1 ? 2 : 4));
    }

    return new Intl.NumberFormat(lang ?? DEFAULT_LANG, {
        minimumFractionDigits: typeof precision === 'number' ? precision : 0,
        maximumFractionDigits: MAX_NUMBER_FORMAT_PRECISION,
        useGrouping: showRankDelimiter,
    }).format(result);
};

const resolvePostfix = (postfix: FormatI18nString, lang: string): string => {
    if (typeof postfix === 'string') {
        return postfix;
    }

    return postfix[lang] ?? postfix.en ?? '';
};

const FALLBACK_UNIT_ENTRY: FormatUnitScaleEntry = {factor: 1, postfix: ''};

const normalizedUnitsCache = new WeakMap<FormatUnitScale, FormatUnitScaleEntry[]>();

const normalizeUnits = (units: FormatUnitScale): FormatUnitScaleEntry[] => {
    const cached = normalizedUnitsCache.get(units);

    if (cached) {
        return cached;
    }

    const {scale} = units;
    const rawEntries = Array.isArray(scale)
        ? scale.map((e) => ({factor: e.factor, postfix: e.postfix}))
        : scale.postfixes.map((postfix, i) => ({factor: Math.pow(scale.base, i), postfix}));

    const valid = rawEntries.filter((e) => Number.isFinite(e.factor) && e.factor > 0);
    valid.sort((a, b) => a.factor - b.factor);

    const deduped: FormatUnitScaleEntry[] = [];

    for (const e of valid) {
        if (deduped.length === 0 || deduped[deduped.length - 1].factor !== e.factor) {
            deduped.push(e);
        }
    }

    const result = deduped.length > 0 ? deduped : [FALLBACK_UNIT_ENTRY];
    normalizedUnitsCache.set(units, result);

    return result;
};

const pickUnitEntry = (value: number, scale: FormatUnitScaleEntry[]): FormatUnitScaleEntry => {
    const av = Math.abs(value);
    let chosen = scale[0];

    for (const e of scale) {
        if (av / e.factor >= 1) {
            chosen = e;
        } else {
            break;
        }
    }

    return chosen;
};

const customUnitFormatter = (
    value: number,
    units: FormatUnitScale,
    options: FormatNumberOptions,
): string => {
    const {lang} = options;

    const normalizedScale = normalizeUnits(units);
    const entry = pickUnitEntry(value, normalizedScale);
    const result = formatScaledNumber(value / entry.factor, options);
    const resolvedPostfix = resolvePostfix(entry.postfix, lang ?? DEFAULT_LANG);
    const resolvedDelimiter = typeof units.delimiter === 'string' ? units.delimiter : ' ';
    const delimiter = resolvedPostfix ? resolvedDelimiter : '';

    return `${result}${delimiter}${resolvedPostfix}`;
};

/** Default axis abbreviation is selected by tick step without a suffix delimiter. */
const defaultNumberUnitScales: FormatUnitScale[] = ['', 'K', 'M', 'B', 'T'].map(
    (postfix, index) => ({
        scale: [{factor: 1000 ** index, postfix}],
        delimiter: '',
    }),
);

export const getDefaultNumberUnits = (value: number): FormatUnitScale => {
    const index = getUnitRate(value, 1000, defaultNumberUnitScales.length);
    return defaultNumberUnitScales[index];
};

/** Internal continuous-legend preset; the public preset deliberately includes a space. */
export const compactNumberUnits: FormatUnitScale = {...FORMAT_UNITS_NUMBERS, delimiter: ''};

export const formatNumber = (value: number | string, options: FormatNumberOptions = {}) => {
    if (Number.isNaN(value) || Number.isNaN(Number(value))) {
        return new Intl.NumberFormat('en').format(Number(value));
    }

    const {
        format = 'number',
        multiplier = 1,
        prefix = '',
        postfix = '',
        units,
        labelMode,
    } = options;

    let changedMultiplier = multiplier;
    let prePostfix = '';

    if (format === 'percent') {
        changedMultiplier = 100;
        prePostfix = '%';
    }

    if (labelMode === 'percent') {
        prePostfix = '%';
    }

    if (units) {
        const unitScale: FormatUnitScale = 'scale' in units ? units : {scale: [units]};
        const formattedValue = customUnitFormatter(
            Number(value) * changedMultiplier,
            unitScale,
            options,
        );

        return `${prefix}${formattedValue}${prePostfix}${postfix}`;
    }

    const formattedValue = formatScaledNumber(Number(value) * changedMultiplier, options);

    return `${prefix}${formattedValue}${prePostfix}${postfix}`;
};
