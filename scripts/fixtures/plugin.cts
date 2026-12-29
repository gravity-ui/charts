import type {ChartDataWithPlugins} from '@gravity-ui/charts';
import type {BasePreparedSeries} from '@gravity-ui/charts/core';
import {defineSeriesPlugin} from '@gravity-ui/charts/core';

interface SampleSeries {
    type: 'sample';
    data: {amount: number}[];
}

export const plugin = defineSeriesPlugin<{
    raw: SampleSeries;
    prepared: BasePreparedSeries & SampleSeries;
    shape: object;
}>({
    type: 'sample',
    series: {prepare: () => []},
    layers: {prepareData: () => ({renderData: []}), render: () => {}},
});

export type SampleChartData = ChartDataWithPlugins<readonly [typeof plugin]>;
