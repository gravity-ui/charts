import type {ChartInteractionSeries, MeaningfulAny} from '~core/types';

import type {ScatterClusterData} from './public-types';

export interface ScatterInteractionItem<T = MeaningfulAny> {
    series: ChartInteractionSeries<'scatter'>;
    point: ScatterClusterData<T>;
}
