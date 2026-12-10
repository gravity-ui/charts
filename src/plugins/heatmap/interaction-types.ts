import type {ChartInteractionSeries, MeaningfulAny} from '~core/types';

import type {HeatmapSeriesData} from './public-types';

export interface HeatmapInteractionItem<T = MeaningfulAny> {
    series: ChartInteractionSeries<'heatmap'>;
    point: HeatmapSeriesData<T>;
}
