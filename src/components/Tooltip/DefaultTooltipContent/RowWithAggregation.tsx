import React from 'react';

import {i18n} from '~core/i18n/tooltip';
import {getFormattedValue, resolveValueFormatLang} from '~core/utils/format';

import type {
    ChartNumberFormat,
    ChartTooltipTotalsAggregationValue,
    ChartTooltipTotalsBuiltInAggregation,
    ValueFormat,
} from '../../../types';
import {block} from '../../../utils';

import {getBuiltInAggregatedValue, getBuiltInAggregationLabel} from './utils';
import type {HoveredValue} from './utils';

const b = block('tooltip');

export function RowWithAggregation(props: {
    aggregation: ChartTooltipTotalsBuiltInAggregation | (() => ChartTooltipTotalsAggregationValue);
    values: HoveredValue[];
    label?: string;
    style?: React.CSSProperties;
    valueFormat?: ValueFormat;
    numberFormat?: ChartNumberFormat;
}) {
    const {aggregation, label, numberFormat, style, valueFormat, values} = props;
    const {t} = i18n.useTranslation();
    let resultLabel = label;

    if (!resultLabel && typeof aggregation === 'string') {
        resultLabel = getBuiltInAggregationLabel({aggregation, t});
    }

    const resultValue =
        typeof aggregation === 'function'
            ? aggregation()
            : getBuiltInAggregatedValue({aggregation, values});
    const formattedResultValue =
        typeof resultValue === 'number'
            ? getFormattedValue({
                  value: resultValue,
                  format: resolveValueFormatLang(valueFormat || {type: 'number'}, numberFormat),
              })
            : resultValue;

    return (
        <div className={b('content-row', {totals: true})} style={style}>
            <span className={b('content-row-totals-label')}>{resultLabel}</span>
            {formattedResultValue && (
                <span className={b('content-row-totals-value')}>{formattedResultValue}</span>
            )}
        </div>
    );
}
