import React from 'react';

import {ChartTestStory} from '../../../playwright/components/ChartTestStory';
import type {ChartData, ChartTooltipRendererArgs} from '../../types';

function renderTooltip(args: ChartTooltipRendererArgs) {
    const {hovered, xAxis, yAxis, yAxes, headerFormat, hoveredPlotBands} = args;
    return (
        <output data-qa="renderer-args">
            {JSON.stringify({
                keys: Object.keys(args).sort(),
                hovered: hovered.map((chunk) => ({
                    type: chunk.series.type,
                    data: chunk.data,
                    closest: chunk.closest,
                    hasDistance: 'distance' in chunk,
                    hasDisplayPosition: 'displayPosition' in chunk,
                })),
                xMin: xAxis?.min,
                firstYAxis: yAxis === yAxes?.[0],
                yMax: yAxes?.map((axis) => axis.max),
                headerFormat,
                hoveredPlotBands: hoveredPlotBands?.map(({custom}) => custom),
            })}
        </output>
    );
}

export function TooltipRendererTestStory({data}: {data: ChartData}) {
    return <ChartTestStory data={{...data, tooltip: {...data.tooltip, renderer: renderTooltip}}} />;
}
