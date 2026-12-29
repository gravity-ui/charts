import {CHART_ERROR_CODE} from '../../libs';
import {chartDataError} from '../i18n/errors';

export function validateBarPadding(
    padding: number | undefined,
    key: 'barPadding' | 'groupPadding' = 'barPadding',
) {
    if (padding === undefined) return;

    if (typeof padding !== 'number' || !Number.isFinite(padding) || padding < 0 || padding > 1) {
        throw chartDataError(CHART_ERROR_CODE.INVALID_DATA, 'label_invalid-series-property', {
            key,
            values: 'a finite number in [0, 1]',
        });
    }
}

// Keep the numeric pixel contract of the existing shared barMaxWidth option.
export function validateBarMaxWidth(width: number | undefined) {
    if (width === undefined) return;

    if (typeof width !== 'number' || !Number.isFinite(width) || width < 1) {
        throw chartDataError(CHART_ERROR_CODE.INVALID_DATA, 'label_invalid-series-property', {
            key: 'barMaxWidth',
            values: 'a finite number of pixels greater than or equal to 1',
        });
    }
}
