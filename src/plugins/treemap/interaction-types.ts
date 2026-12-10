import type {ChartInteractionSeries, MeaningfulAny} from '~core/types';

import type {TreemapSeriesData} from './public-types';

export interface TreemapInteractionItem<T = MeaningfulAny> {
    series: ChartInteractionSeries<'treemap'>;
    point: TreemapSeriesData<T>;
}
