import type {ChartInteractionSeries, ChartShapePoint, MeaningfulAny} from '~core/types';

import type {RadarSeriesData} from './public-types';

export interface RadarInteractionItem<T = MeaningfulAny> {
    series: ChartInteractionSeries<'radar'>;
    point: RadarSeriesData<T> | ChartShapePoint<RadarSeriesData<T>>;
}
