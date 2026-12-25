import React from 'react';

import {Chart} from '@gravity-ui/charts';
import type {ChartData} from '@gravity-ui/charts';

import type {ExampleMeta} from '../gallery';

const data: ChartData = {
    xAxis: {min: 0, max: 14, title: {text: 'Sprint day'}},
    yAxis: [{type: 'category', categories: ['Sandy', 'Squidward', 'Patrick', 'SpongeBob']}],
    series: {
        options: {'x-range': {groupPadding: 0.25, barPadding: 0.15}},
        data: [
            {
                type: 'x-range',
                name: 'Tasks',
                grouping: true,
                dataLabels: {enabled: true},
                data: [
                    {y: 'SpongeBob', x0: 0, x1: 5, label: 'Flip patties'},
                    {y: 'SpongeBob', x0: 7, x1: 12, label: 'Catch jellyfish'},
                    {y: 'Patrick', x0: 1, x1: 7, label: 'Plan a nap'},
                    {y: 'Patrick', x0: 8, x1: 14, label: 'Take the nap'},
                    {y: 'Squidward', x0: 0, x1: 6, label: 'Paint self-portrait'},
                    {y: 'Squidward', x0: 7, x1: 11, label: 'Play clarinet'},
                    {y: 'Sandy', x0: 2, x1: 7, label: 'Build rocket'},
                    {y: 'Sandy', x0: 9, x1: 14, label: 'Fly to Texas'},
                ],
            },
            {
                type: 'x-range',
                name: 'Fixes',
                grouping: true,
                dataLabels: {enabled: true},
                data: [
                    {y: 'SpongeBob', x0: 2, x1: 6, label: 'Fix spatula'},
                    {y: 'SpongeBob', x0: 9, x1: 14, label: 'Mend net'},
                    {y: 'Patrick', x0: 0, x1: 4, label: 'Tilt rock'},
                    {y: 'Patrick', x0: 6, x1: 11, label: 'Mute alarm'},
                    {y: 'Squidward', x0: 1, x1: 5, label: 'Fix easel'},
                    {y: 'Squidward', x0: 8, x1: 13, label: 'Replace reed'},
                    {y: 'Sandy', x0: 0, x1: 5, label: 'Seal dome'},
                    {y: 'Sandy', x0: 6, x1: 11, label: 'Patch suit'},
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
    description: 'Track tasks and fixes on separate rows for each team member.',
    docsUrl: 'pages/guides/series-types/x-range.html#grouping',
} satisfies ExampleMeta;
