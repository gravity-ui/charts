import React from 'react';

import type {Meta, StoryObj} from '@storybook/react';

import {Chart} from '@gravity-ui/charts';
import {boxplotPlugin} from '@gravity-ui/charts-boxplot';
import type {BoxplotChartData} from '@gravity-ui/charts-boxplot';

function Boxplot({data}: {data: BoxplotChartData}) {
    return (
        <div style={{height: 360}}>
            <Chart data={data} plugins={[boxplotPlugin]} />
        </div>
    );
}

export default {title: 'Boxplot', component: Boxplot} satisfies Meta<typeof Boxplot>;

export const Grouped: StoryObj<typeof Boxplot> = {
    args: {
        data: {
            xAxis: {type: 'category', categories: ['Search', 'Details']},
            yAxis: [{type: 'linear', title: {text: 'Response time, ms'}}],
            legend: {enabled: true},
            tooltip: {enabled: true, valueFormat: {type: 'number', precision: 1}},
            series: {
                options: {
                    boxplot: {
                        groupPadding: 0.15,
                        barPadding: 0.25,
                        barMaxWidth: 44,
                        borderWidth: 1,
                        borderRadius: 4,
                        median: {lineWidth: 2, lineColor: '#182138'},
                        whiskers: {lineWidth: 1, capWidth: '60%'},
                        outliers: {marker: {radius: 4, symbol: 'circle'}},
                        states: {hover: {enabled: true}, inactive: {enabled: true, opacity: 0.4}},
                    },
                },
                data: [
                    {
                        type: 'boxplot',
                        name: 'Before release',
                        yAxis: 0,
                        color: '#2471B9',
                        legend: {groupId: 'before'},
                        dataLabels: {enabled: true, statistic: 'median'},
                        data: [
                            {
                                x: 'Search',
                                low: 10,
                                q1: 14,
                                median: 18,
                                q3: 22,
                                high: 28,
                                outliers: [48],
                                custom: {id: 'search'},
                            },
                            {x: 'Details', low: 15, q1: 21, median: 26, q3: 34, high: 45},
                        ],
                    },
                    {
                        type: 'boxplot',
                        name: 'After release',
                        color: '#AC406C',
                        legend: {groupId: 'after'},
                        data: [
                            {
                                x: 'Search',
                                low: 7,
                                q1: 10,
                                median: 13,
                                q3: 15,
                                high: 21,
                                outliers: [35],
                            },
                            {x: 'Details', low: 13, q1: 16, median: 22, q3: 27, high: 31},
                        ],
                    },
                ],
            },
        },
    },
};

export const TiedQuartiles: StoryObj<typeof Boxplot> = {
    args: {
        data: {
            xAxis: {type: 'category', categories: ['North', 'West', 'South', 'East']},
            yAxis: [{title: {text: 'Temperature, °C'}}],
            series: {
                options: {boxplot: {outliers: {marker: {symbol: 'diamond', radius: 4}}}},
                data: [
                    {
                        type: 'boxplot',
                        name: 'Morning temperature',
                        dataLabels: {enabled: true, statistic: 'high'},
                        data: [
                            {x: 0, low: -8, q1: -2, median: -2, q3: -2, high: 0, outliers: [-11]},
                            {x: 1, low: 2, q1: 2, median: 2, q3: 2, high: 2},
                            {x: 2, low: 2, q1: 4, median: 6, q3: 8, high: 9, outliers: [13]},
                            {x: 3, low: -4, q1: -2, median: 0, q3: 2, high: 4},
                        ],
                    },
                ],
            },
        },
    },
};
