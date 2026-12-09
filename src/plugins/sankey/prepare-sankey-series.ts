import type {ScaleOrdinal} from 'd3-scale';
import get from 'es-toolkit/compat/get';

import {DEFAULT_DATALABELS_STYLE} from '~core/constants';
import type {PreparedLegendOptions} from '~core/series/types';
import {prepareLegendSymbol} from '~core/series/utils';
import {getUniqId} from '~core/utils';
import {withSourcePoint} from '~core/utils/source-point';

import type {ChartSeriesOptions} from '../../types';

import type {PreparedSankeySeries} from './prepared-series';
import type {SankeySeries} from './public-types';

type PrepareSankeySeriesArgs = {
    colorScale: ScaleOrdinal<string, string>;
    legend: PreparedLegendOptions;
    series: SankeySeries[];
    seriesOptions?: ChartSeriesOptions;
};

export function prepareSankeySeries(args: PrepareSankeySeriesArgs) {
    const {colorScale, legend, series} = args;

    return series.map<PreparedSankeySeries>((s) => {
        const id = getUniqId();
        const name = s.name || '';
        const color = colorScale(name);

        const preparedSeries: PreparedSankeySeries = {
            color,
            data: s.data.map((d) =>
                withSourcePoint(d, {
                    custom: d.custom,
                    name: d.name,
                    color: d.color ?? colorScale(d.name),
                    links: d.links,
                }),
            ),
            dataLabels: {
                enabled: get(s, 'dataLabels.enabled', true),
                style: Object.assign({}, DEFAULT_DATALABELS_STYLE, s.dataLabels?.style),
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
            cursor: get(s, 'cursor', null),
            tooltip: s.tooltip,
            custom: s.custom,
        };

        return preparedSeries;
    });
}
