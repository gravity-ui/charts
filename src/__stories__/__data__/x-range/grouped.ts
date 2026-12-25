import type {ChartData} from '../../../types';

const day = (date: number) => Date.UTC(2026, 2, date);

export const xRangeGroupedData: ChartData = {
    xAxis: {
        type: 'datetime',
        min: day(2),
        max: day(17),
        ticks: {values: [2, 4, 6, 8, 10, 12, 14, 16].map(day)},
        labels: {dateFormat: 'D MMM'},
    },
    yAxis: [{type: 'category', categories: ['In review', 'In progress']}],
    series: {
        options: {'x-range': {groupPadding: 0.18, barPadding: 0.12}},
        data: [
            {
                type: 'x-range',
                name: 'Web',
                grouping: true,
                dataLabels: {enabled: true},
                data: [
                    {y: 'In progress', x0: day(3), x1: day(8), label: 'Checkout'},
                    {y: 'In progress', x0: day(9), x1: day(15), label: 'Order history'},
                    {y: 'In review', x0: day(2), x1: day(6), label: 'Search'},
                ],
            },
            {
                type: 'x-range',
                name: 'API',
                grouping: true,
                dataLabels: {enabled: true},
                data: [
                    {y: 'In progress', x0: day(5), x1: day(12), label: 'Payments'},
                    {y: 'In review', x0: day(4), x1: day(9), label: 'Catalog'},
                ],
            },
            {
                type: 'x-range',
                name: 'QA',
                grouping: true,
                dataLabels: {enabled: true},
                data: [{y: 'In progress', x0: day(10), x1: day(16), label: 'Regression tests'}],
            },
        ],
    },
};
