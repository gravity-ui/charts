import type {ChartInteractionSeries, ChartShapePoint, MeaningfulAny} from '~core/types';

import type {AreaSeriesData} from './public-types';

export interface AreaInteractionItem<T = MeaningfulAny> {
    series: ChartInteractionSeries<'area'>;
    point: AreaSeriesData<T> | ChartShapePoint<AreaSeriesData<T>>;
}
