import type {ChartInteractionSeries, MeaningfulAny} from '~core/types';

import type {FunnelSeriesData} from './public-types';

export interface FunnelInteractionItem<T = MeaningfulAny> {
    series: ChartInteractionSeries<'funnel'>;
    point: FunnelSeriesData<T>;
}
