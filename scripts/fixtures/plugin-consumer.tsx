import React from 'react';

import type {ChartConfig} from '@gravity-ui/charts-boxplot/chart-config.d.ts';

import {Chart, ChartTooltipContent, getDefaultTooltipHeaderFormat} from '@gravity-ui/charts';
import {isSeriesOfType} from '@gravity-ui/charts/core';
import type {
    BasePreparedSeries,
    PrepareShapeDataArgs,
    ValidateSeriesArgs,
} from '@gravity-ui/charts/core';
import {boxplotPlugin} from '@gravity-ui/charts-boxplot';
import type {BoxplotChartData} from '@gravity-ui/charts-boxplot';

declare const config: ChartConfig;
const plugins = [boxplotPlugin] as const;
const data: BoxplotChartData = {
    ...config,
    tooltip: {renderer: (args) => <ChartTooltipContent {...args} plugins={plugins} />},
};

getDefaultTooltipHeaderFormat({seriesData: data.series.data, plugins});
<Chart data={config} plugins={plugins} />;
<Chart data={data} plugins={plugins} />;
// @ts-expect-error The standard chart must stay closed to plugin series.
<Chart data={config} />;

interface SampleSeries extends BasePreparedSeries {
    type: 'sample';
    values: number[];
}

declare const layer: PrepareShapeDataArgs<SampleSeries>;
for (const item of layer.allSeries ?? []) {
    if (item.type === 'other-plugin') {
        // @ts-expect-error Another plugin does not promise a values array.
        item.values.map(String);
    }
    if (isSeriesOfType(item, 'sample')) {
        item.values.map((value) => value.toFixed());
    }
}

declare const validation: ValidateSeriesArgs<{type: 'sample'; data: number[]}>;
for (const item of validation.allSeries) {
    if (item.type === 'other-plugin') {
        // @ts-expect-error Another plugin's data is unknown.
        item.data[0].toFixed();
    }
    if (isSeriesOfType(item, 'sample')) {
        item.data[0].toFixed();
    }
}
