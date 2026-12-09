import type {ChartInteractionSeries, MeaningfulAny} from '~core/types';

import type {WaterfallSeriesData} from './public-types';

export interface WaterfallInteractionItem<T = MeaningfulAny> {
    series: ChartInteractionSeries<'waterfall'>;
    point: WaterfallSeriesData<T>;
}
