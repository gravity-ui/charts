import React from 'react';

import {ChartTestStory} from '../../../playwright/components/ChartTestStory';
import type {ChartData} from '../../types';

export function BarYFormatterTestStory({wide}: {wide: boolean}) {
    const labelRef = React.useRef('');
    labelRef.current = wide ? 'Updated label with additional details' : 'Initial label';
    const data = React.useMemo<ChartData>(
        () => ({
            legend: {enabled: false},
            xAxis: {min: 0, padding: {max: 0}, endOnTick: false},
            yAxis: [{type: 'category', categories: ['A']}],
            series: {
                data: [
                    {
                        type: 'bar-y',
                        name: 'Bar',
                        data: [{x: 100, y: 'A'}],
                        dataLabels: {
                            enabled: true,
                            format: {type: 'custom', formatter: () => labelRef.current},
                        },
                    },
                ],
            },
        }),
        [],
    );
    return <ChartTestStory styles={{width: wide ? 600 : 400}} data={data} />;
}
