import React from 'react';

import {Chart} from '@gravity-ui/charts';
import {boxplotPlugin} from '@gravity-ui/charts-boxplot';
import type {BoxplotChartData} from '@gravity-ui/charts-boxplot';

import type {ExampleMeta} from '../gallery';

const data: BoxplotChartData = {
    title: {text: 'Heroes III: Creature speed by tier'},
    xAxis: {
        type: 'category',
        categories: ['Tier 1', 'Tier 2', 'Tier 3', 'Tier 4', 'Tier 5', 'Tier 6', 'Tier 7'],
        grid: {enabled: false},
    },
    yAxis: [{title: {text: 'Speed'}}],
    series: {
        data: [
            {
                type: 'boxplot',
                name: 'Speed',
                data: [
                    {x: 'Tier 1', low: 4, q1: 4.25, median: 5, q3: 6.75, high: 9},
                    {x: 'Tier 2', low: 3, q1: 4, median: 6, q3: 6.75, high: 9},
                    {x: 'Tier 3', low: 3, q1: 5, median: 6, q3: 7, high: 9, outliers: [13]},
                    {x: 'Tier 4', low: 4, q1: 5, median: 6, q3: 7, high: 9, outliers: [12]},
                    {x: 'Tier 5', low: 3, q1: 5.25, median: 6, q3: 7, high: 8, outliers: [11, 11]},
                    {x: 'Tier 6', low: 5, q1: 7, median: 7.5, q3: 9, high: 11, outliers: [13]},
                    {x: 'Tier 7', low: 5, q1: 9, median: 11, q3: 15, high: 21},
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
    title: 'Creature speed by tier',
    description:
        'Compare speed distributions across seven creature tiers in Heroes of Might and Magic III.',
    docsUrl: 'pages/guides/series-types/boxplot.html#example',
    gallery: {order: 0},
} satisfies ExampleMeta;
