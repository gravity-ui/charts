import type {BasePreparedSeries} from '~core/series/types';

import type {BaseTextStyle, ValueFormat} from '../../types';

import type {SankeySeries, SankeySeriesData} from './public-types';

export type PreparedSankeySeries = {
    type: SankeySeries['type'];
    data: SankeySeriesData[];
    dataLabels: {
        enabled: boolean;
        style: BaseTextStyle;
        format?: ValueFormat;
    };
} & BasePreparedSeries &
    Omit<SankeySeries, keyof BasePreparedSeries>;
