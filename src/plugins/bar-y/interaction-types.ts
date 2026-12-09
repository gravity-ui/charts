import type {ChartInteractionSeries, MeaningfulAny} from '~core/types';

import type {BarYSeriesData} from './public-types';

export interface BarYInteractionItem<T = MeaningfulAny> {
    series: ChartInteractionSeries<'bar-y'>;
    point: BarYSeriesData<T>;
}
