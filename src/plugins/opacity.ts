import {chartDataError} from '~core/i18n/errors';

import {CHART_ERROR_CODE} from '../libs';

export function validateOpacity(
    opacity: number | null | undefined,
    key: string,
    options?: {allowNull: boolean},
) {
    if (opacity === undefined || (options?.allowNull && opacity === null)) return;

    if (typeof opacity !== 'number' || !Number.isFinite(opacity) || opacity < 0 || opacity > 1) {
        throw chartDataError(CHART_ERROR_CODE.INVALID_DATA, 'label_invalid-series-property', {
            key,
            values: options?.allowNull
                ? 'null or a finite number in [0, 1]'
                : 'a finite number in [0, 1]',
        });
    }
}
