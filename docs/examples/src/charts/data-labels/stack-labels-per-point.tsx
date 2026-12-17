import React from 'react';

import {Chart} from '@gravity-ui/charts';
import type {ChartData} from '@gravity-ui/charts';

import type {ExampleMeta} from '../gallery';

const data: ChartData = {
    xAxis: {type: 'category', categories: ['Jan', 'Feb', 'Mar']},
    yAxis: [{max: 50}],
    series: {
        options: {
            'bar-x': {stackLabels: {enabled: true}},
        },
        data: [
            {
                type: 'bar-x',
                name: 'Online',
                stacking: 'normal',
                data: [
                    {x: 'Jan', y: 10},
                    {x: 'Feb', y: 20, stackLabels: {enabled: false}},
                    {x: 'Mar', y: 30, stackLabels: {enabled: false}},
                ],
            },
            {
                type: 'bar-x',
                name: 'In store',
                stacking: 'normal',
                data: [
                    {x: 'Jan', y: 5},
                    {x: 'Feb', y: 8, stackLabels: {enabled: false}},
                    {x: 'Mar', y: 12},
                ],
            },
        ],
    },
};

export default function StackLabelsPerPointExample() {
    return (
        <div style={{height: '100%'}}>
            <Chart data={data} />
        </div>
    );
}

export const meta = {
    seriesType: 'Bar-X',
    title: 'Show totals at selected points',
    description: 'Hide the February total while keeping both sales channels in the March total.',
    docsUrl: 'pages/guides/data-labels.html#show-totals-at-selected-points',
    gallery: {group: 'data-labels'},
} satisfies ExampleMeta;
