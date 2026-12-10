import type {BasePreparedSeries} from '~core/series/types';

import type {BaseTextStyle, ValueFormat} from '../../types';

import type {HeatmapSeries, HeatmapSeriesData} from './public-types';

export type PreparedHeatmapSeries = {
    type: HeatmapSeries['type'];
    data: HeatmapSeriesData[];
    dataLabels: {
        enabled: boolean;
        style: BaseTextStyle;
        html: boolean;
        format?: ValueFormat;
    };
    borderWidth: number;
    borderColor: string;
} & BasePreparedSeries;
