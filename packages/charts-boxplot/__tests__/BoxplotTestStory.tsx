import React from 'react';

import {Chart} from '@gravity-ui/charts';

import {boxplotPlugin} from '@gravity-ui/charts-boxplot';
import type {BoxplotChartData} from '@gravity-ui/charts-boxplot';

export function BoxplotTestStory({data}: {data: BoxplotChartData}) {
    const [selection, setSelection] = React.useState('');
    const config = React.useMemo<BoxplotChartData>(
        () => ({
            ...data,
            chart: {
                events: {
                    clickMode: 'plot',
                    click: ({targets, chart, position}) => {
                        const nearest = position && chart?.getClosest(position, {mode: 'tooltip'});
                        setSelection(
                            JSON.stringify({
                                hits: targets?.map((item) =>
                                    'outlierIndex' in item ? item.outlierIndex : 'box',
                                ),
                                nearest:
                                    nearest && 'outlierIndex' in nearest
                                        ? nearest.outlierIndex
                                        : nearest?.series.name,
                            }),
                        );
                    },
                },
            },
        }),
        [data],
    );
    return (
        <React.Fragment>
            <div style={{width: 540, height: 340}}>
                <Chart data={config} plugins={[boxplotPlugin]} />
            </div>
            <output>{selection}</output>
        </React.Fragment>
    );
}
