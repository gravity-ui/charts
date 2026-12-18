import type {ChartDataV1} from '../types';

// Never called: the checks are type-level only.
export function checkNumberFormatUnitV1(): ChartDataV1[] {
    return [
        {
            xAxis: {labels: {numberFormat: {unit: 'k'}}},
            yAxis: [{labels: {numberFormat: {unit: 'auto', precision: 1}}}],
            series: {data: []},
        },
        {
            // @ts-expect-error The v1 unit is accepted only in axis label formats.
            chart: {formats: {number: {unit: 'k'}}},
            series: {data: []},
        },
        {
            // @ts-expect-error The chart number format has no number format options.
            chart: {formats: {number: {lang: 'en', precision: 2}}},
            series: {data: []},
        },
    ];
}
