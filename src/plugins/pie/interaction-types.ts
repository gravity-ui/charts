import type {ChartInteractionSeries, MeaningfulAny} from '~core/types';

import type {PieSeriesData} from './public-types';

export interface PieInteractionItem<T = MeaningfulAny> {
    series: ChartInteractionSeries<'pie'>;
    point: PieSeriesData<T>;
}
