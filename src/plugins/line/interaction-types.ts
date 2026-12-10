import type {ChartInteractionSeries, ChartShapePoint, MeaningfulAny} from '~core/types';

import type {LineSeriesData} from './public-types';

export interface LineInteractionItem<T = MeaningfulAny> {
    series: ChartInteractionSeries<'line'>;
    point: LineSeriesData<T> | ChartShapePoint<LineSeriesData<T>>;
}
