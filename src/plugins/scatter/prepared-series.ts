import type {
    BasePreparedAxisRelatedSeries,
    BasePreparedSeries,
    PreparedSeriesMarker,
} from '~core/series/types';
import type {PointMarkerOptions} from '~core/types/chart/marker';

import type {BaseTextStyle, ValueFormat} from '../../types';

import type {ScatterSeries, ScatterSeriesData} from './public-types';

export type PreparedScatterSeries = {
    type: ScatterSeries['type'];
    data: ScatterSeriesData[];
    cluster: {
        enabled: boolean;
        layoutAlgorithm: {type: 'grid'; gridSize: number | string};
        overlapMode: 'allow' | 'shift';
        minimumClusterSize: number;
        marker: Required<Omit<PointMarkerOptions, 'color'>> & Pick<PointMarkerOptions, 'color'>;
        dataLabels: {
            enabled: boolean;
            allowOverlap: boolean;
            format?: ValueFormat;
            style: BaseTextStyle;
        };
    };
    dataLabels: {
        enabled: boolean;
        style: BaseTextStyle;
        padding: number;
        allowOverlap: boolean;
        html: boolean;
        format?: ValueFormat;
    };
    marker: PreparedSeriesMarker;
    yAxis: number;
} & BasePreparedSeries &
    BasePreparedAxisRelatedSeries;
