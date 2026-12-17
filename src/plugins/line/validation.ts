import {chartDataError} from '~core/i18n/errors';

import {CHART_ERROR_CODE} from '../../libs';

export function validateLabelAnchor({series}: {series: {dataLabels?: {anchor?: unknown}}}) {
    const anchor = series.dataLabels?.anchor;
    if (anchor !== undefined && anchor !== 'center' && anchor !== 'marker-edge') {
        throw chartDataError(CHART_ERROR_CODE.INVALID_DATA, 'label_invalid-series-property', {
            key: 'dataLabels.anchor',
            values: ['center', 'marker-edge'],
        });
    }
}
