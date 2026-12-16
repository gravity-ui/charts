import {i18n} from '~core/validation/i18n';

import {CHART_ERROR_CODE, ChartError} from '../../libs';

const AVAILABLE_INTERPOLATION_TYPES = ['linear', 'monotone', 'cardinal', 'step'];
const AVAILABLE_STEP_POSITIONS = ['middle', 'before', 'after'];

interface ValidatableSeries {
    interpolation?: unknown;
}

interface ValidateInterpolationArgs {
    series: ValidatableSeries;
}

function throwInvalidSeriesProperty(key: string, values: string | string[]): never {
    throw new ChartError({
        code: CHART_ERROR_CODE.INVALID_DATA,
        message: i18n('label_invalid-series-property', {key, values}),
    });
}

export function validateInterpolation({series}: ValidateInterpolationArgs) {
    const {interpolation} = series;
    if (interpolation === undefined) {
        return;
    }

    if (
        typeof interpolation !== 'object' ||
        interpolation === null ||
        Array.isArray(interpolation)
    ) {
        throwInvalidSeriesProperty('interpolation.type', AVAILABLE_INTERPOLATION_TYPES);
    }

    const {type, tension, position} = interpolation as {
        tension?: unknown;
        type?: unknown;
        position?: unknown;
    };
    if (typeof type !== 'string' || !AVAILABLE_INTERPOLATION_TYPES.includes(type)) {
        throwInvalidSeriesProperty('interpolation.type', AVAILABLE_INTERPOLATION_TYPES);
    }

    if (
        type === 'cardinal' &&
        tension !== undefined &&
        (typeof tension !== 'number' || !Number.isFinite(tension) || tension < 0 || tension > 1)
    ) {
        throwInvalidSeriesProperty('interpolation.tension', '0 ≤ tension ≤ 1');
    }

    if (
        type === 'step' &&
        position !== undefined &&
        (typeof position !== 'string' || !AVAILABLE_STEP_POSITIONS.includes(position))
    ) {
        throwInvalidSeriesProperty('interpolation.position', AVAILABLE_STEP_POSITIONS);
    }
}
