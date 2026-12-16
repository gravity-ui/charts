import type {ErrorsTranslate} from '~core/i18n/errors';

import {CHART_ERROR_CODE, ChartError} from '../../libs';

export function validateLabelAnchor({
    series,
    t,
}: {
    series: {dataLabels?: {anchor?: unknown}};
    t: ErrorsTranslate;
}) {
    const anchor = series.dataLabels?.anchor;
    if (anchor !== undefined && anchor !== 'center' && anchor !== 'marker-edge') {
        throw new ChartError({
            code: CHART_ERROR_CODE.INVALID_DATA,
            message: t('label_invalid-series-property', {
                key: 'dataLabels.anchor',
                values: ['center', 'marker-edge'],
            }),
        });
    }
}
