import type {ChartDataWithPlugins} from '@gravity-ui/charts';

import type {SampleChartData, plugin} from './plugin.cjs';

declare const data: SampleChartData;
const config: ChartDataWithPlugins<readonly [typeof plugin]> = data;
config.series.data.push({type: 'sample', data: [{amount: 3}]});
// @ts-expect-error Only the registered external type is accepted.
config.series.data.push({type: 'unregistered', data: [{amount: 3}]});
