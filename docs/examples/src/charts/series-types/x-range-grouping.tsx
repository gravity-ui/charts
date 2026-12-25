import React from 'react';

import {Chart} from '@gravity-ui/charts';
import type {ChartData} from '@gravity-ui/charts';

import type {ExampleMeta} from '../gallery';

const data: ChartData = {
    xAxis: {min: 0, max: 14, title: {text: 'Day'}},
    yAxis: [{type: 'category', categories: ['Search', 'Checkout']}],
    series: {
        options: {'x-range': {groupPadding: 0.2, barPadding: 0.15}},
        data: [
            {
                type: 'x-range',
                name: 'Planned development',
                grouping: true,
                groupId: 'dev',
                data: [
                    {y: 'Checkout', x0: 1, x1: 8},
                    {y: 'Search', x0: 3, x1: 11},
                ],
            },
            {
                type: 'x-range',
                name: 'Actual development',
                grouping: true,
                groupId: 'dev',
                barPadding: 0.6,
                data: [
                    {y: 'Checkout', x0: 2, x1: 9},
                    {y: 'Search', x0: 3, x1: 10},
                ],
            },
            {
                type: 'x-range',
                name: 'Testing',
                grouping: true,
                data: [
                    {y: 'Checkout', x0: 7, x1: 11},
                    {y: 'Search', x0: 9, x1: 13},
                ],
            },
        ],
    },
};

export default function XRangeGroupingExample() {
    return (
        <div style={{height: '100%'}}>
            <Chart data={data} />
        </div>
    );
}

export const meta = {
    seriesType: 'X-Range',
    title: 'Grouped intervals',
    description: 'Compare planned and actual development on one row and show testing on another.',
    docsUrl: 'pages/guides/series-types/x-range.html#grouping',
} satisfies ExampleMeta;
