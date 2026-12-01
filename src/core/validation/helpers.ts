import {color as parseColor} from 'd3-color';
import get from 'es-toolkit/compat/get';

import {CHART_ERROR_CODE, ChartError, MAX_NUMBER_FORMAT_PRECISION} from '../../libs';
import {DEFAULT_AXIS_TYPE} from '../constants';
import {i18n} from '../i18n';
import type {ChartXAxis, ChartYAxis, ValueFormat} from '../types';

function invalid(message: string): never {
    throw new ChartError({code: CHART_ERROR_CODE.INVALID_DATA, message});
}

function isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function validateObject(value: unknown, path: string) {
    if (value !== undefined && !isObject(value)) {
        invalid(`${path} must be an object`);
    }
}

export function validateEnabled(options: {enabled?: boolean} | undefined, path: string) {
    validateObject(options, path);
    validateBoolean(options?.enabled, `${path}.enabled`);
}

function validateBoolean(value: unknown, path: string) {
    if (value !== undefined && typeof value !== 'boolean') {
        invalid(`${path} must be a boolean`);
    }
}

export function validateString(value: unknown, path: string) {
    if (value !== undefined && typeof value !== 'string') {
        invalid(`${path} must be a string`);
    }
}

function validateLocale(value: unknown, path: string) {
    if (value === undefined) return;
    if (typeof value !== 'string') invalid(`${path} must be a string`);
    try {
        Intl.getCanonicalLocales(value);
    } catch {
        invalid(`${path} must be a valid BCP 47 language tag`);
    }
}

function validatePositiveNumber(value: unknown, path: string) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
        invalid(`${path} must be a finite positive number`);
    }
}

function validateUnitPostfix(value: unknown, path: string) {
    if (typeof value === 'string') return;
    if (!isObject(value)) {
        invalid(`${path} must be a string or a dictionary of localized strings`);
    }
    for (const [locale, text] of Object.entries(value)) {
        validateString(text, `${path}.${locale}`);
    }
}

function validateUnitEntry(value: unknown, path: string) {
    if (!isObject(value)) invalid(`${path} must be an object`);
    validatePositiveNumber(value.factor, `${path}.factor`);
    validateUnitPostfix(value.postfix, `${path}.postfix`);
}

function validateUnits(units: unknown, path: string) {
    if (units === undefined) return;
    if (!isObject(units)) invalid(`${path} must be an object`);
    if (!('scale' in units)) {
        validateUnitEntry(units, path);
        return;
    }

    validateString(units.delimiter, `${path}.delimiter`);
    const {scale} = units;
    if (Array.isArray(scale)) {
        scale.forEach((unit, index) => validateUnitEntry(unit, `${path}.scale[${index}]`));
        return;
    }
    if (!isObject(scale)) invalid(`${path}.scale must be an array or an object`);
    validatePositiveNumber(scale.base, `${path}.scale.base`);
    if (!Array.isArray(scale.postfixes)) {
        invalid(`${path}.scale.postfixes must be an array`);
    }
    scale.postfixes.forEach((postfix, index) =>
        validateUnitPostfix(postfix, `${path}.scale.postfixes[${index}]`),
    );
}

export function validateValueFormat(format: ValueFormat | undefined, path: string) {
    validateObject(format, path);
    if (format === undefined) return;
    switch (format.type) {
        case 'number': {
            const {precision, multiplier, format: displayMode} = format;
            if (
                precision !== undefined &&
                precision !== 'auto' &&
                (!Number.isInteger(precision) ||
                    precision < 0 ||
                    precision > MAX_NUMBER_FORMAT_PRECISION)
            ) {
                invalid(
                    `${path}.precision must be "auto" or an integer from 0 to ${MAX_NUMBER_FORMAT_PRECISION}`,
                );
            }
            if (
                displayMode !== undefined &&
                displayMode !== 'number' &&
                displayMode !== 'percent'
            ) {
                invalid(`${path}.format must be "number" or "percent"`);
            }
            if (multiplier !== undefined && !Number.isFinite(multiplier)) {
                invalid(`${path}.multiplier must be a finite number`);
            }
            validateBoolean(format.showRankDelimiter, `${path}.showRankDelimiter`);
            validateString(format.labelMode, `${path}.labelMode`);
            validateString(format.prefix, `${path}.prefix`);
            validateString(format.postfix, `${path}.postfix`);
            validateLocale(format.lang, `${path}.lang`);
            validateUnits(format.units, `${path}.units`);
            return;
        }
        case 'date':
            validateString(format.format, `${path}.format`);
            return;
        case 'custom':
            if (typeof format.formatter !== 'function') {
                invalid(`${path}.formatter must be a function`);
            }
            return;
        default:
            invalid(`${path}.type must be "number", "date", or "custom"`);
    }
}

interface XYDataPoint {
    x?: unknown;
    y?: unknown;
}

interface XYValidationSeries {
    name: string;
    yAxis?: number;
    data: XYDataPoint[];
}

interface PercentStackingValidationSeries extends XYValidationSeries {
    stacking?: 'normal' | 'percent';
}

export function validatePercentStackingValues(args: {
    series: PercentStackingValidationSeries;
    valueKey: keyof XYDataPoint;
    valueAxisType?: ChartXAxis['type'];
}) {
    const {series, valueKey, valueAxisType} = args;
    if (
        series.stacking === 'percent' &&
        series.data.some((point) => {
            const rawValue = point[valueKey];
            const value =
                typeof rawValue === 'string' && valueAxisType !== 'category'
                    ? Number(rawValue)
                    : rawValue;
            return typeof value === 'number' && value < 0;
        })
    ) {
        throw new ChartError({
            code: CHART_ERROR_CODE.INVALID_DATA,
            message: i18n('error', 'label_invalid-percent-stacking-value', {
                key: valueKey,
                seriesName: series.name,
            }),
        });
    }
}

export function validateXYSeries(args: {
    series: XYValidationSeries;
    xAxis?: ChartXAxis;
    yAxis?: ChartYAxis[];
}) {
    const {series, xAxis, yAxis = []} = args;

    const yAxisIndex = get(series, 'yAxis', 0);
    const seriesYAxis = yAxis[yAxisIndex];
    if (yAxisIndex !== 0 && typeof seriesYAxis === 'undefined') {
        throw new ChartError({
            code: CHART_ERROR_CODE.INVALID_DATA,
            message: i18n('error', 'label_invalid-y-axis-index', {
                index: yAxisIndex,
                seriesName: series.name,
            }),
        });
    }

    const xType = get(xAxis, 'type', DEFAULT_AXIS_TYPE);
    const yType = get(seriesYAxis, 'type', DEFAULT_AXIS_TYPE);

    series.data.forEach(({x, y}) => {
        switch (xType) {
            case 'category': {
                if (typeof x !== 'string' && typeof x !== 'number' && x !== null) {
                    throw new ChartError({
                        code: CHART_ERROR_CODE.INVALID_DATA,
                        message: i18n('error', 'label_invalid-axis-category-data-point', {
                            key: 'x',
                            seriesName: series.name,
                        }),
                    });
                }

                break;
            }
            case 'datetime': {
                if (typeof x !== 'number') {
                    throw new ChartError({
                        code: CHART_ERROR_CODE.INVALID_DATA,
                        message: i18n('error', 'label_invalid-axis-datetime-data-point', {
                            key: 'x',
                            seriesName: series.name,
                        }),
                    });
                }

                break;
            }
            case 'linear':
            case 'logarithmic': {
                if (typeof x !== 'number' && x !== null) {
                    throw new ChartError({
                        code: CHART_ERROR_CODE.INVALID_DATA,
                        message: i18n(
                            'error',
                            xType === 'logarithmic'
                                ? 'label_invalid-axis-logarithmic-data-point'
                                : 'label_invalid-axis-linear-data-point',
                            {key: 'x', seriesName: series.name},
                        ),
                    });
                }
            }
        }
        switch (yType) {
            case 'category': {
                if (typeof y !== 'string' && typeof y !== 'number' && y !== null) {
                    throw new ChartError({
                        code: CHART_ERROR_CODE.INVALID_DATA,
                        message: i18n('error', 'label_invalid-axis-category-data-point', {
                            key: 'y',
                            seriesName: series.name,
                        }),
                    });
                }

                break;
            }
            case 'datetime': {
                if (typeof y !== 'number') {
                    throw new ChartError({
                        code: CHART_ERROR_CODE.INVALID_DATA,
                        message: i18n('error', 'label_invalid-axis-datetime-data-point', {
                            key: 'y',
                            seriesName: series.name,
                        }),
                    });
                }

                break;
            }
            case 'linear':
            case 'logarithmic': {
                if (typeof y !== 'number' && y !== null) {
                    throw new ChartError({
                        code: CHART_ERROR_CODE.INVALID_DATA,
                        message: i18n(
                            'error',
                            yType === 'logarithmic'
                                ? 'label_invalid-axis-logarithmic-data-point'
                                : 'label_invalid-axis-linear-data-point',
                            {key: 'y', seriesName: series.name},
                        ),
                    });
                }
            }
        }
    });
}

export function validateAxisPlotValues(args: {
    series: XYValidationSeries;
    xAxis?: ChartXAxis;
    yAxis?: ChartYAxis[];
}) {
    const {series, xAxis, yAxis = []} = args;

    const yAxisIndex = get(series, 'yAxis', 0);
    const seriesYAxis = yAxis[yAxisIndex];
    if (yAxisIndex !== 0 && typeof seriesYAxis === 'undefined') {
        throw new ChartError({
            code: CHART_ERROR_CODE.INVALID_DATA,
            message: i18n('error', 'label_invalid-y-axis-index', {
                index: yAxisIndex,
                seriesName: series.name,
            }),
        });
    }

    const xPlotBands = get(xAxis, 'plotBands', []);
    const yPlotBands = get(yAxis, 'plotBands', []);

    if (!xPlotBands.length && !yPlotBands.length) {
        return;
    }

    const xType = get(xAxis, 'type', DEFAULT_AXIS_TYPE);
    const yType = get(seriesYAxis, 'type', DEFAULT_AXIS_TYPE);

    xPlotBands.forEach(({from = 0, to = 0}) => {
        const fromNotEqualTo = typeof to !== typeof from;

        if (fromNotEqualTo) {
            throw new ChartError({
                code: CHART_ERROR_CODE.INVALID_OPTION_TYPE,
                message: i18n('error', 'label_axis-plot-band-options-not-equal', {
                    axis: 'x',
                    option: 'from',
                }),
            });
        }

        switch (xType) {
            case 'category': {
                const invalidFrom = typeof from !== 'string' && typeof from !== 'number';
                const invalidTo = typeof to !== 'string' && typeof to !== 'number';
                if (invalidFrom) {
                    throw new ChartError({
                        code: CHART_ERROR_CODE.INVALID_OPTION_TYPE,
                        message: i18n('error', 'label_invalid-axis-plot-band-option', {
                            axis: 'x',
                            option: 'from',
                        }),
                    });
                }

                if (invalidTo) {
                    throw new ChartError({
                        code: CHART_ERROR_CODE.INVALID_OPTION_TYPE,
                        message: i18n('error', 'label_invalid-axis-plot-band-option', {
                            axis: 'x',
                            option: 'to',
                        }),
                    });
                }

                break;
            }
            case 'linear':
            case 'datetime': {
                const invalidFrom = typeof from !== 'number';
                const invalidTo = typeof to !== 'number';
                if (invalidFrom) {
                    throw new ChartError({
                        code: CHART_ERROR_CODE.INVALID_OPTION_TYPE,
                        message: i18n('error', 'label_invalid-axis-plot-band-option', {
                            axis: 'x',
                            option: 'from',
                        }),
                    });
                }

                if (invalidTo) {
                    throw new ChartError({
                        code: CHART_ERROR_CODE.INVALID_OPTION_TYPE,
                        message: i18n('error', 'label_invalid-axis-plot-band-option', {
                            axis: 'x',
                            option: 'to',
                        }),
                    });
                }

                break;
            }
        }
    });

    yPlotBands.forEach(({from = 0, to = 0}) => {
        const fromNotEqualTo = typeof to !== typeof from;

        if (fromNotEqualTo) {
            throw new ChartError({
                code: CHART_ERROR_CODE.INVALID_OPTION_TYPE,
                message: i18n('error', 'label_axis-plot-band-options-not-equal', {
                    axis: 'x',
                    option: 'from',
                }),
            });
        }

        switch (yType) {
            case 'category': {
                const invalidFrom = typeof from !== 'string' && typeof from !== 'number';
                const invalidTo = typeof to !== 'string' && typeof to !== 'number';
                if (invalidFrom) {
                    throw new ChartError({
                        code: CHART_ERROR_CODE.INVALID_OPTION_TYPE,
                        message: i18n('error', 'label_invalid-axis-plot-band-option', {
                            axis: 'y',
                            option: 'from',
                        }),
                    });
                }

                if (invalidTo) {
                    throw new ChartError({
                        code: CHART_ERROR_CODE.INVALID_OPTION_TYPE,
                        message: i18n('error', 'label_invalid-axis-plot-band-option', {
                            axis: 'y',
                            option: 'to',
                        }),
                    });
                }

                break;
            }
            case 'linear':
            case 'datetime': {
                const invalidFrom = typeof from !== 'number';
                const invalidTo = typeof to !== 'number';
                if (invalidFrom) {
                    throw new ChartError({
                        code: CHART_ERROR_CODE.INVALID_OPTION_TYPE,
                        message: i18n('error', 'label_invalid-axis-plot-band-option', {
                            axis: 'y',
                            option: 'from',
                        }),
                    });
                }

                if (invalidTo) {
                    throw new ChartError({
                        code: CHART_ERROR_CODE.INVALID_OPTION_TYPE,
                        message: i18n('error', 'label_invalid-axis-plot-band-option', {
                            axis: 'y',
                            option: 'to',
                        }),
                    });
                }

                break;
            }
        }
    });
}

export function validateStacking({series}: {series: {stacking?: string}}) {
    const availableStackingValues = ['normal', 'percent'];

    if (series.stacking && !availableStackingValues.includes(series.stacking)) {
        throw new ChartError({
            code: CHART_ERROR_CODE.INVALID_DATA,
            message: i18n('error', 'label_invalid-series-property', {
                key: 'stacking',
                values: availableStackingValues,
            }),
        });
    }
}

function isValidSeriesColor(color: unknown) {
    if (color === undefined || typeof color === 'string') {
        return true;
    }

    if (typeof color !== 'object' || color === null || Array.isArray(color)) {
        return false;
    }

    const gradient = color as {angle?: unknown; stops?: unknown; type?: unknown};
    if (gradient.type !== 'linear-gradient' || !Array.isArray(gradient.stops)) {
        return false;
    }

    const {angle, stops} = gradient;
    if (angle !== undefined && (typeof angle !== 'number' || !Number.isFinite(angle))) {
        return false;
    }

    if (stops.length < 2) {
        return false;
    }

    let previousOffset = 0;
    for (const stop of stops) {
        if (typeof stop !== 'object' || stop === null || Array.isArray(stop)) {
            return false;
        }

        const {color: stopColor, offset} = stop as {color?: unknown; offset?: unknown};
        if (
            typeof stopColor !== 'string' ||
            parseColor(stopColor) === null ||
            typeof offset !== 'number' ||
            !Number.isFinite(offset) ||
            offset < previousOffset ||
            offset > 1
        ) {
            return false;
        }
        previousOffset = offset;
    }

    return true;
}

export function validateSeriesColor({color, seriesName}: {color: unknown; seriesName: string}) {
    if (!isValidSeriesColor(color)) {
        throw new ChartError({
            code: CHART_ERROR_CODE.INVALID_DATA,
            message: i18n('error', 'label_invalid-series-color', {
                seriesName,
            }),
        });
    }
}
