import type {ChartInteractionSeries, ChartShapePoint, MeaningfulAny} from '~core/types';

import type {AreaRangeSeriesData} from './public-types';

export interface AreaRangeInteractionItem<T = MeaningfulAny> {
    series: ChartInteractionSeries<'area-range'>;
    point: AreaRangeSeriesData<T> | ChartShapePoint<AreaRangeSeriesData<T>>;
}
