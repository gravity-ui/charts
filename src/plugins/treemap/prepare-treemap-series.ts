import type {ScaleOrdinal} from 'd3-scale';
import get from 'es-toolkit/compat/get';

import {DEFAULT_DATALABELS_STYLE, LayoutAlgorithm} from '~core/constants';
import {DEFAULT_DATALABELS_PADDING} from '~core/series/constants';
import type {PreparedLegendOptions} from '~core/series/types';
import {prepareLegendSymbol} from '~core/series/utils';
import {getUniqId} from '~core/utils';

import type {ChartSeriesOptions} from '../../types';

import type {PreparedTreemapSeries} from './prepared-series';
import type {TreemapSeries} from './public-types';

type PrepareTreemapSeriesArgs = {
    colorScale: ScaleOrdinal<string, string>;
    legend: PreparedLegendOptions;
    series: TreemapSeries[];
    seriesOptions?: ChartSeriesOptions;
};

export function prepareTreemap(args: PrepareTreemapSeriesArgs) {
    const {colorScale, legend, series} = args;

    return series.map<PreparedTreemapSeries>((s) => {
        const id = getUniqId();
        const name = s.name || '';
        const color = s.color || colorScale(name);

        const preparedSeries: PreparedTreemapSeries = {
            color,
            data: s.data,
            dataLabels: {
                enabled: get(s, 'dataLabels.enabled', true),
                style: Object.assign({}, DEFAULT_DATALABELS_STYLE, s.dataLabels?.style),
                padding: get(s, 'dataLabels.padding', DEFAULT_DATALABELS_PADDING),
                allowOverlap: get(s, 'dataLabels.allowOverlap', false),
                html: get(s, 'dataLabels.html', false),
                align: get(s, 'dataLabels.align', 'left'),
                format: s.dataLabels?.format,
            },
            id,
            type: s.type,
            name,
            visible: get(s, 'visible', true),
            legend: {
                enabled: get(s, 'legend.enabled', legend.enabled),
                symbol: prepareLegendSymbol(s),
                groupId: s.legend?.groupId ?? getUniqId(),
                source: s.legend,
                itemText: s.legend?.itemText ?? name,
            },
            levels: s.levels ?? [],
            layoutAlgorithm: get(s, 'layoutAlgorithm', LayoutAlgorithm.Binary),
            cursor: get(s, 'cursor', null),
            sorting: {
                enabled: false,
                direction: 'desc',
                ...s.sorting,
            },
            tooltip: s.tooltip,
            custom: s.custom,
        };

        return preparedSeries;
    });
}
