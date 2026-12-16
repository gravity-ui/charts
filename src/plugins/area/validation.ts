import type {ErrorsTranslate} from '~core/i18n/errors';
import {getSeriesStackId} from '~core/series/utils';

import {CHART_ERROR_CODE, ChartError} from '../../libs';
import type {ChartSeries, SeriesInterpolation} from '../../types';
import {validateInterpolation} from '../interpolation/validation';

import type {AreaSeries} from './public-types';

/**
 * Returns a normalized key for checking that interpolation settings match within an area stack.
 */
function getNormalizedInterpolationKey(interpolation?: SeriesInterpolation) {
    switch (interpolation?.type) {
        case 'cardinal':
            return `cardinal:${interpolation.tension ?? 0}`;
        case 'step':
            return `step:${interpolation.position ?? 'after'}`;
        default:
            return interpolation?.type ?? 'linear';
    }
}

export function validateAreaInterpolation(
    series: AreaSeries,
    allSeries: readonly ChartSeries[],
    t: ErrorsTranslate,
) {
    validateInterpolation({series, t});
    if (!series.stacking && !series.stackId) {
        return;
    }

    const stackId = getSeriesStackId(series);
    const interpolation = getNormalizedInterpolationKey(series.interpolation);
    for (const other of allSeries) {
        if (
            other.type !== 'area' ||
            (other.yAxis ?? 0) !== (series.yAxis ?? 0) ||
            getSeriesStackId(other) !== stackId
        ) {
            continue;
        }
        validateInterpolation({series: other, t});
        if (getNormalizedInterpolationKey(other.interpolation) !== interpolation) {
            throw new ChartError({
                code: CHART_ERROR_CODE.INVALID_DATA,
                message: t('label_inconsistent-area-stack-interpolation', {
                    firstSeries: series.name,
                    secondSeries: other.name,
                }),
            });
        }
    }
}
