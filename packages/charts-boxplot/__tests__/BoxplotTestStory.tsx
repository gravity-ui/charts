import React from 'react';

import {Chart} from '@gravity-ui/charts';

import {boxplotPlugin} from '@gravity-ui/charts-boxplot';
import type {BoxplotChartData} from '@gravity-ui/charts-boxplot';

export function BoxplotTestStory({data}: {data: BoxplotChartData}) {
    const [sourceMatches, setSourceMatches] = React.useState<boolean>();
    const [selection, setSelection] = React.useState('');
    const config = React.useMemo<BoxplotChartData>(
        () => ({
            ...data,
            chart: {
                events: {
                    clickMode: 'plot',
                    click: ({targets, chart, position}) => {
                        const nearest = position && chart?.getClosest(position, {mode: 'tooltip'});
                        const source = data.series.data[0].data[0];
                        setSourceMatches(
                            targets?.[0]?.point === source &&
                                nearest?.point === source &&
                                position !== undefined &&
                                chart?.getClosest(position)?.point === source,
                        );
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
            <output data-source-matches={sourceMatches}>{selection}</output>
        </React.Fragment>
    );
}
