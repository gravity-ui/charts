import React from 'react';

import {ChartTestStory} from '../../../playwright/components/ChartTestStory';
import type {ChartData, ChartTooltipRendererArgs} from '../../types';

function renderTooltip({hovered}: ChartTooltipRendererArgs) {
    return (
        <output data-qa="renderer-hovered">
            {JSON.stringify(
                hovered.map((chunk) => ({
                    type: chunk.series.type,
                    data: chunk.data,
                    closest: chunk.closest,
                    hasDistance: 'distance' in chunk,
                    hasDisplayPosition: 'displayPosition' in chunk,
                })),
            )}
        </output>
    );
}

export function TooltipRendererTestStory({data}: {data: ChartData}) {
    return <ChartTestStory data={{...data, tooltip: {...data.tooltip, renderer: renderTooltip}}} />;
}
