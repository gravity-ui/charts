import React from 'react';

import {Chart} from '@gravity-ui/charts';
import {boxplotPlugin} from '@gravity-ui/charts-boxplot';
import type {BoxplotChartData} from '@gravity-ui/charts-boxplot';

export function Boxplot({data, height = 360}: {data: BoxplotChartData; height?: number}) {
    return (
        <div style={{height}}>
            <Chart data={data} plugins={[boxplotPlugin]} />
        </div>
    );
}
