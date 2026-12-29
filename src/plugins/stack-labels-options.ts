import isEqual from 'es-toolkit/compat/isEqual';

import {DEFAULT_DATALABELS_STYLE} from '~core/constants';
import {chartDataError} from '~core/i18n/errors';
import type {RawSeriesPeer} from '~core/series/plugin';
import {resolveValueFormatLang} from '~core/utils/format';
import {isSeriesOfType} from '~core/utils/series-type-guards';

import {CHART_ERROR_CODE, DEFAULT_LANG} from '../libs';
import type {AreaSeries, BarXSeries, BarYSeries, ChartNumberFormat} from '../types';

import type {PointStackLabelsOptions, StackLabelsOptions} from './stack-labels-types';

function validateStackLabelsAggregation(aggregation: StackLabelsOptions['aggregation']) {
    if (aggregation === undefined || aggregation === 'sum' || typeof aggregation === 'function') {
        return;
    }

    throw chartDataError(CHART_ERROR_CODE.INVALID_DATA, 'label_invalid-series-property', {
        key: 'stackLabels.aggregation',
        values: 'sum or a function',
    });
}

function validateStackLabelsMode(mode: StackLabelsOptions['mode']) {
    if (mode === undefined || mode === 'perSign' || mode === 'allSigns') return;

    throw chartDataError(CHART_ERROR_CODE.INVALID_DATA, 'label_invalid-series-property', {
        key: 'stackLabels.mode',
        values: 'perSign or allSigns',
    });
}

interface StackLabelPoint {
    stackLabels?: PointStackLabelsOptions;
}

function validatePointStackLabels({stackLabels}: StackLabelPoint, index: number) {
    if (stackLabels === undefined) {
        return;
    }

    if (
        !stackLabels ||
        typeof stackLabels !== 'object' ||
        Array.isArray(stackLabels) ||
        (stackLabels.enabled !== undefined && typeof stackLabels.enabled !== 'boolean')
    ) {
        throw chartDataError(CHART_ERROR_CODE.INVALID_DATA, 'label_invalid-series-property', {
            key: `data[${index}].stackLabels`,
            values: '{enabled?: boolean}',
        });
    }
}

function optsIntoStackLabels(point: StackLabelPoint) {
    return point.stackLabels?.enabled === true;
}

export function resolveStackLabelsOptions(
    defaults: StackLabelsOptions | undefined,
    series: Pick<BarXSeries | BarYSeries | AreaSeries, 'stacking' | 'stackLabels' | 'data'>,
    chartNumberFormat: ChartNumberFormat | undefined,
) {
    if (!series.stacking) {
        return undefined;
    }

    const overrides = series.stackLabels;
    const seriesEnabled = overrides?.enabled ?? defaults?.enabled ?? false;
    if (!seriesEnabled && !series.data.some(optsIntoStackLabels)) {
        return undefined;
    }

    const options = {
        aggregation: overrides?.aggregation ?? defaults?.aggregation ?? 'sum',
        enabled: true,
        mode: overrides?.mode ?? defaults?.mode ?? 'perSign',
        format: resolveValueFormatLang(overrides?.format ?? defaults?.format, chartNumberFormat),
        style: {...DEFAULT_DATALABELS_STYLE, ...defaults?.style, ...overrides?.style},
        padding: overrides?.padding ?? defaults?.padding ?? 5,
        allowOverlap: overrides?.allowOverlap ?? defaults?.allowOverlap ?? false,
    } satisfies StackLabelsOptions;

    // Disabling a label on a point keeps its value in the total.
    return {
        options,
        includesPoint: (point: StackLabelPoint) => seriesEnabled || optsIntoStackLabels(point),
    };
}

export function validateStackLabelsOptions(args: {
    series: BarXSeries | BarYSeries | AreaSeries;
    allSeries: readonly RawSeriesPeer[];
    options?: StackLabelsOptions;
    chartNumberFormat?: ChartNumberFormat;
}) {
    const {series, allSeries, options, chartNumberFormat} = args;
    // Collection validation runs once per plugin, including initially hidden series.
    if (allSeries.find((item) => item.type === series.type) !== series) {
        return;
    }

    validateStackLabelsAggregation(options?.aggregation);
    validateStackLabelsMode(options?.mode);
    // Formats without `lang` render in the chart language, else in format-number's default.
    const renderedNumberFormat = {lang: chartNumberFormat?.lang ?? DEFAULT_LANG};
    const stacks = new Map<string, {name: string; options: StackLabelsOptions}>();
    for (const stacked of allSeries) {
        if (!isSeriesOfType(stacked, series.type)) {
            continue;
        }

        validateStackLabelsAggregation(stacked.stackLabels?.aggregation);
        validateStackLabelsMode(stacked.stackLabels?.mode);
        stacked.data.forEach(validatePointStackLabels);

        const resolved = resolveStackLabelsOptions(options, stacked, renderedNumberFormat)?.options;
        if (!resolved) {
            continue;
        }

        const axis = 'yAxis' in stacked ? (stacked.yAxis ?? 0) : 0;
        const key = JSON.stringify([axis, stacked.stackId || '']);
        const previous = stacks.get(key);
        if (previous && !isEqual(previous.options, resolved)) {
            throw chartDataError(
                CHART_ERROR_CODE.INVALID_DATA,
                'label_inconsistent-stack-labels-options',
                {
                    firstSeries: previous.name,
                    secondSeries: stacked.name,
                },
            );
        }
        stacks.set(key, {name: stacked.name, options: resolved});
    }
}
