import type {ChartDataWithPlugins} from '@gravity-ui/charts';
import {defineSeriesPlugin} from '@gravity-ui/charts/plugin';
import type {DefinedPlugin} from '@gravity-ui/charts/plugin';

import {interaction, tooltip} from './interaction.js';
import {prepareData} from './layout.js';
import {render} from './renderer.js';
import {axes, measureBounds, series} from './series.js';
import type {BoxplotTypes} from './types.js';

export * from './public-types.js';

export const boxplotPlugin: DefinedPlugin<BoxplotTypes> = defineSeriesPlugin<BoxplotTypes>({
    type: 'boxplot',
    series,
    axes,
    measureBounds,
    layers: {prepareData, render},
    interaction,
    tooltip,
});

export type BoxplotChartData = ChartDataWithPlugins<readonly [typeof boxplotPlugin]>;
