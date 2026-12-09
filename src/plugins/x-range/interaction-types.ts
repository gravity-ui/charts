import type {ChartInteractionSeries, MeaningfulAny} from '~core/types';

import type {XRangeSeriesData} from './public-types';

export interface XRangeInteractionItem<T = MeaningfulAny> {
    series: ChartInteractionSeries<'x-range'>;
    point: XRangeSeriesData<T>;
}
