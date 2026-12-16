import type {ErrorsTranslate} from '~core/i18n/errors';

import {CHART_ERROR_CODE, ChartError} from '../../libs';

const AVAILABLE_INTERPOLATION_TYPES = ['linear', 'monotone', 'cardinal', 'step'];
const AVAILABLE_STEP_POSITIONS = ['middle', 'before', 'after'];

interface ValidatableSeries {
    interpolation?: unknown;
}

interface ValidateInterpolationArgs {
    series: ValidatableSeries;
    t: ErrorsTranslate;
}

function throwInvalidSeriesProperty(
    key: string,
    values: string | string[],
    t: ErrorsTranslate,
): never {
    throw new ChartError({
        code: CHART_ERROR_CODE.INVALID_DATA,
        message: t('label_invalid-series-property', {key, values}),
    });
}

export function validateInterpolation({series, t}: ValidateInterpolationArgs) {
    const {interpolation} = series;
    if (interpolation === undefined) {
        return;
    }

    if (
        typeof interpolation !== 'object' ||
        interpolation === null ||
        Array.isArray(interpolation)
    ) {
        throwInvalidSeriesProperty('interpolation.type', AVAILABLE_INTERPOLATION_TYPES, t);
    }

    const {type, tension, position} = interpolation as {
        tension?: unknown;
        type?: unknown;
        position?: unknown;
    };
    if (typeof type !== 'string' || !AVAILABLE_INTERPOLATION_TYPES.includes(type)) {
        throwInvalidSeriesProperty('interpolation.type', AVAILABLE_INTERPOLATION_TYPES, t);
    }

    if (
        type === 'cardinal' &&
        tension !== undefined &&
        (typeof tension !== 'number' || !Number.isFinite(tension) || tension < 0 || tension > 1)
    ) {
        throwInvalidSeriesProperty('interpolation.tension', '0 ≤ tension ≤ 1', t);
    }

    if (
        type === 'step' &&
        position !== undefined &&
        (typeof position !== 'string' || !AVAILABLE_STEP_POSITIONS.includes(position))
    ) {
        throwInvalidSeriesProperty('interpolation.position', AVAILABLE_STEP_POSITIONS, t);
    }
}
