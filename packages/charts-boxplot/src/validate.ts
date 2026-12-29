import {
    CHART_ERROR_CODE,
    ChartError,
    SymbolType,
    parseNonNegativeSize,
    validateBarMaxWidth,
    validateBarPadding,
    validateBoolean,
    validateObject,
    validateSeriesLegend,
    validateString,
    validateTextStyle,
    validateValueFormat,
} from '@gravity-ui/charts/core';

import type {BoxplotSeriesOptions} from './public-types.js';
import {statistics} from './types.js';
import type {BoxplotPlugin} from './types.js';

function invalid(path: string, expected: string): never {
    throw new ChartError({
        code: CHART_ERROR_CODE.INVALID_DATA,
        message: `${path} must be ${expected}`,
    });
}

function numeric(value: number | undefined, path: string, min = 0, max = Infinity) {
    if (value !== undefined && (!Number.isFinite(value) || value < min || value > max)) {
        invalid(path, `a finite number in [${min}, ${max}]`);
    }
}

function validateOptions(options: BoxplotSeriesOptions) {
    validateObject(options, 'boxplot');
    validateBarPadding(options.groupPadding, 'groupPadding');
    validateBarPadding(options.barPadding);
    validateBarMaxWidth(options.barMaxWidth);
    numeric(options.borderWidth, 'boxplot.borderWidth');
    numeric(options.borderRadius, 'boxplot.borderRadius');
    validateObject(options.median, 'boxplot.median');
    numeric(options.median?.lineWidth, 'boxplot.median.lineWidth');
    validateString(options.median?.lineColor, 'boxplot.median.lineColor');
    validateObject(options.whiskers, 'boxplot.whiskers');
    numeric(options.whiskers?.lineWidth, 'boxplot.whiskers.lineWidth');
    const cap = options.whiskers?.capWidth;
    if (cap !== undefined && !parseNonNegativeSize(cap)) {
        invalid('boxplot.whiskers.capWidth', 'a nonnegative pixel or percentage size');
    }
    validateObject(options.outliers, 'boxplot.outliers');
    const marker = options.outliers?.marker;
    validateObject(marker, 'boxplot.outliers.marker');
    numeric(marker?.borderWidth, 'boxplot.outliers.marker.borderWidth');
    if (marker?.radius !== undefined && (!Number.isFinite(marker.radius) || marker.radius <= 0)) {
        invalid('boxplot.outliers.marker.radius', 'a positive finite number');
    }
    validateString(marker?.borderColor, 'boxplot.outliers.marker.borderColor');
    validateString(marker?.color, 'boxplot.outliers.marker.color');
    if (
        marker?.symbol !== undefined &&
        !Object.values<string>(SymbolType).includes(marker.symbol)
    ) {
        invalid('boxplot.outliers.marker.symbol', 'a supported symbol');
    }
    const states = options.states;
    validateObject(states, 'boxplot.states');
    validateObject(states?.hover, 'boxplot.states.hover');
    validateObject(states?.inactive, 'boxplot.states.inactive');
    validateBoolean(states?.hover?.enabled, 'boxplot.states.hover.enabled');
    validateBoolean(states?.inactive?.enabled, 'boxplot.states.inactive.enabled');
    numeric(states?.hover?.brightness, 'boxplot.states.hover.brightness', -Infinity);
    numeric(states?.inactive?.opacity, 'boxplot.states.inactive.opacity', 0, 1);
}

export const validate: NonNullable<BoxplotPlugin['series']['validate']> = ({
    series,
    seriesOptions,
    xAxis,
    yAxis,
}) => {
    const prefix = `boxplot "${series.name}"`;
    const categories = xAxis?.categories;
    if (
        xAxis?.type !== 'category' ||
        !Array.isArray(categories) ||
        !categories.length ||
        categories.some((c) => typeof c !== 'string')
    ) {
        invalid(`${prefix}.xAxis`, 'a category axis with unique category names');
    }
    const axis = series.yAxis === undefined ? 0 : series.yAxis;
    if (
        !Number.isInteger(axis) ||
        axis < 0 ||
        axis >= (yAxis?.length || 1) ||
        (yAxis?.[axis]?.type ?? 'linear') !== 'linear'
    ) {
        invalid(`${prefix}.yAxis`, 'the index of a linear Y axis');
    }
    if (typeof series.name !== 'string') {
        invalid('boxplot.name', 'a string');
    }
    if (seriesOptions?.boxplot !== undefined) {
        validateOptions(seriesOptions.boxplot);
    }
    validateSeriesLegend(series.legend, `${prefix}.legend`);
    validateString(series.color, `${prefix}.color`);
    validateBoolean(series.visible, `${prefix}.visible`);
    validateString(series.cursor, `${prefix}.cursor`);
    validateObject(series.tooltip, `${prefix}.tooltip`);
    validateBoolean(series.tooltip?.enabled, `${prefix}.tooltip.enabled`);
    validateValueFormat(series.tooltip?.valueFormat, `${prefix}.tooltip.valueFormat`);
    numeric(series.borderRadius, `${prefix}.borderRadius`);
    const labels = series.dataLabels;
    validateObject(labels, `${prefix}.dataLabels`);
    validateTextStyle(labels?.style, `${prefix}.dataLabels.style`);
    validateBoolean(labels?.enabled, `${prefix}.dataLabels.enabled`);
    validateBoolean(labels?.html, `${prefix}.dataLabels.html`);
    validateBoolean(labels?.allowOverlap, `${prefix}.dataLabels.allowOverlap`);
    validateValueFormat(labels?.format, `${prefix}.dataLabels.format`);
    numeric(labels?.padding, `${prefix}.dataLabels.padding`);
    if (!Array.isArray(series.data)) {
        invalid(`${prefix}.data`, 'an array');
    }
    const available = new Set(categories);
    for (const [index, point] of series.data.entries()) {
        const path = `${prefix}.data[${index}]`;
        if (!point) {
            invalid(path, 'a box');
        }
        let category: string | undefined;
        if (typeof point.x === 'string') {
            category = point.x;
        } else if (Number.isInteger(point.x)) {
            category = categories[point.x];
        }
        if (category === undefined || !available.delete(category)) {
            invalid(`${path}.x`, 'a unique category name or index');
        }
        if (
            point.label !== undefined &&
            typeof point.label !== 'string' &&
            !Number.isFinite(point.label)
        ) {
            invalid(`${path}.label`, 'a string or a finite number');
        }
        validateObject(point.dataLabels, `${path}.dataLabels`);
        validateObject(point.tooltip, `${path}.tooltip`);
        validateString(point.color, `${path}.color`);
        validateBoolean(point.dataLabels?.enabled, `${path}.dataLabels.enabled`);
        validateBoolean(point.tooltip?.enabled, `${path}.tooltip.enabled`);
        let previous = -Infinity;
        for (const key of statistics) {
            const value = point[key];
            if (!Number.isFinite(value) || value < previous) {
                invalid(`${path}.${key}`, 'finite with low ≤ q1 ≤ median ≤ q3 ≤ high');
            }
            previous = value;
        }
        if (point.outliers !== undefined) {
            if (!Array.isArray(point.outliers)) {
                invalid(`${path}.outliers`, 'an array');
            }
            for (const [i, value] of point.outliers.entries()) {
                if (!Number.isFinite(value) || (value >= point.low && value <= point.high)) {
                    invalid(`${path}.outliers[${i}]`, 'finite and outside [low, high]');
                }
            }
        }
    }
};
