import React from 'react';

import {Chart} from '@gravity-ui/charts';
import {boxplotPlugin} from '@gravity-ui/charts-boxplot';
import type {BoxplotChartData} from '@gravity-ui/charts-boxplot';

import type {ExampleMeta} from '../gallery';

const data: BoxplotChartData = {
    xAxis: {type: 'category', categories: ['Search', 'Details', 'Checkout']},
    yAxis: [{title: {text: 'Response time, ms'}}],
    series: {
        options: {boxplot: {borderRadius: 4}},
        data: [
            {
                type: 'boxplot',
                name: 'Response time',
                dataLabels: {enabled: true},
                data: [
                    {x: 'Search', low: 10, q1: 14, median: 18, q3: 22, high: 28, outliers: [48]},
                    {x: 'Details', low: 15, q1: 21, median: 26, q3: 34, high: 45},
                    {x: 'Checkout', low: 12, q1: 16, median: 20, q3: 27, high: 35},
                ],
            },
        ],
    },
};

export default function BoxplotExample() {
    return (
        <div style={{height: '100%'}}>
            <Chart data={data} plugins={[boxplotPlugin]} />
        </div>
    );
}

export const meta = {
    seriesType: 'Boxplot',
    title: 'Response time distributions',
    description: 'Compare medians, quartiles, whiskers and individual outliers by endpoint.',
    docsUrl: 'pages/guides/series-types/boxplot.html#example',
    gallery: {order: 0},
} satisfies ExampleMeta;
