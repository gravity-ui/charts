import React from 'react';

import {Chart} from '@gravity-ui/charts';
import type {ChartData} from '@gravity-ui/charts';

import type {ExampleMeta} from '../gallery';

const march = (day: number) => Date.UTC(2026, 2, day);

const data: ChartData = {
    xAxis: {
        type: 'datetime',
        padding: {max: '2%'},
        labels: {dateFormat: 'D MMM'},
    },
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
                    {y: 'SpongeBob', x0: march(2), x1: march(7), label: 'Flip patties'},
                    {y: 'SpongeBob', x0: march(9), x1: march(14), label: 'Catch jellyfish'},
                    {y: 'Patrick', x0: march(3), x1: march(9), label: 'Plan a nap'},
                    {y: 'Patrick', x0: march(10), x1: march(16), label: 'Take the nap'},
                    {y: 'Squidward', x0: march(2), x1: march(8), label: 'Paint self-portrait'},
                    {y: 'Squidward', x0: march(9), x1: march(13), label: 'Play clarinet'},
                    {y: 'Sandy', x0: march(4), x1: march(9), label: 'Build rocket'},
                    {y: 'Sandy', x0: march(11), x1: march(16), label: 'Fly to Texas'},
                ],
            },
            {
                type: 'x-range',
                name: 'Fixes',
                grouping: true,
                dataLabels: {enabled: true},
                data: [
                    {y: 'SpongeBob', x0: march(4), x1: march(8), label: 'Fix spatula'},
                    {y: 'SpongeBob', x0: march(11), x1: march(16), label: 'Mend net'},
                    {y: 'Patrick', x0: march(2), x1: march(6), label: 'Tilt rock'},
                    {y: 'Patrick', x0: march(8), x1: march(13), label: 'Mute alarm'},
                    {y: 'Squidward', x0: march(3), x1: march(7), label: 'Fix easel'},
                    {y: 'Squidward', x0: march(10), x1: march(15), label: 'Replace reed'},
                    {y: 'Sandy', x0: march(2), x1: march(7), label: 'Seal dome'},
                    {y: 'Sandy', x0: march(8), x1: march(13), label: 'Patch suit'},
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
