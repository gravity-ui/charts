import type {ErrorsTranslate} from '~core/i18n/errors';

import {CHART_ERROR_CODE, ChartError} from '../libs';

import type {
    BarSeriesDataLabelPlacementFallback,
    BarSeriesDataLabelPlacementOptions,
    BarSeriesDataLabelPlacementPosition,
} from './bar-data-labels';

const POSITIONS: BarSeriesDataLabelPlacementPosition[] = ['outside', 'inside-end', 'inside-center'];

export function resolveBarLabelPlacement(
    placement: BarSeriesDataLabelPlacementOptions['placement'],
): BarSeriesDataLabelPlacementPosition[] | undefined {
    return placement === 'auto' ? ['outside', 'inside-end'] : placement;
}

export function validateBarLabelPlacement(
    options: BarSeriesDataLabelPlacementOptions | undefined,
    t: ErrorsTranslate,
) {
    const {placement, placementFallback} = options ?? {};
    if (
        placement !== undefined &&
        placement !== 'auto' &&
        (!Array.isArray(placement) ||
            !placement.length ||
            !Array.from(placement).every((position) => POSITIONS.includes(position)))
    ) {
        throw new ChartError({
            code: CHART_ERROR_CODE.INVALID_DATA,
            message: t('label_invalid-series-property', {
                key: 'dataLabels.placement',
                values: 'auto or a nonempty array of outside, inside-end, inside-center',
            }),
        });
    }
    if (placementFallback !== undefined && !['show', 'hide'].includes(placementFallback)) {
        throw new ChartError({
            code: CHART_ERROR_CODE.INVALID_DATA,
            message: t('label_invalid-series-property', {
                key: 'dataLabels.placementFallback',
                values: 'show, hide',
            }),
        });
    }
}

export interface PreparedBarLabelPlacement {
    /** Candidate positions resolved by the plugin. */
    placement?: BarSeriesDataLabelPlacementPosition[];
    placementFallback: BarSeriesDataLabelPlacementFallback;
}
