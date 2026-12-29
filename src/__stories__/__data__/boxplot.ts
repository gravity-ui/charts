import type {BoxplotChartData} from '@gravity-ui/charts-boxplot';

export const boxplotBasicData = {
    xAxis: {type: 'category', categories: ['Search', 'Details', 'Checkout']},
    yAxis: [{title: {text: 'Response time, ms'}}],
    series: {
        data: [
            {
                type: 'boxplot',
                name: 'Response time',
                data: [
                    {x: 'Search', low: 10, q1: 14, median: 18, q3: 22, high: 28, outliers: [48]},
                    {x: 'Details', low: 15, q1: 21, median: 26, q3: 34, high: 45},
                    {x: 'Checkout', low: 12, q1: 16, median: 20, q3: 27, high: 35},
                ],
            },
        ],
    },
} satisfies BoxplotChartData;
