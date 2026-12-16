import type {ErrorsTranslate} from '~core/i18n/errors';

import {CHART_ERROR_CODE, ChartError} from '../libs';

export function validateOpacity(
    opacity: number | null | undefined,
    key: string,
    t: ErrorsTranslate,
    options?: {allowNull: boolean},
) {
    if (opacity === undefined || (options?.allowNull && opacity === null)) return;

    if (typeof opacity !== 'number' || !Number.isFinite(opacity) || opacity < 0 || opacity > 1) {
        throw new ChartError({
            code: CHART_ERROR_CODE.INVALID_DATA,
            message: t('label_invalid-series-property', {
                key,
                values: options?.allowNull
                    ? 'null or a finite number in [0, 1]'
                    : 'a finite number in [0, 1]',
            }),
        });
    }
}
