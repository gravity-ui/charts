import type {DashStyle} from '~core/constants';
import type {BasePreparedSeries} from '~core/series/types';

import type {BaseTextStyle, ValueFormat} from '../../types';

import type {XRangeSeries, XRangeSeriesData} from './public-types';

export type PreparedXRangeSeries = {
    type: XRangeSeries['type'];
    data: XRangeSeriesData[];
    grouping: boolean;
    /** Rows occupied before zoom or range-slider filtering. */
    rowValues?: ReadonlySet<string | number>;
    groupId?: string;
    barPadding: number;
    borderRadius: number;
    borderWidth: number;
    borderColor: string;
    borderDashStyle: DashStyle;
    opacity: number | null;
    dataLabels: {
        enabled: boolean;
        style: BaseTextStyle;
        html: boolean;
        padding: number;
        format?: ValueFormat;
    };
} & BasePreparedSeries;
