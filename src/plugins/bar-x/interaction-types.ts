import type {ChartInteractionSeries, MeaningfulAny} from '~core/types';

import type {BarXSeriesData} from './public-types';

export interface BarXInteractionItem<T = MeaningfulAny> {
    series: ChartInteractionSeries<'bar-x'>;
    point: BarXSeriesData<T>;
}
