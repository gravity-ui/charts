import type {Meta, StoryObj} from '@storybook/react';

import {boxplotBasicData, boxplotFactionData, boxplotGroupedData} from '../__data__';

import {Boxplot} from './Boxplot';

const meta: Meta<typeof Boxplot> = {
    title: 'Additional visualizations/Boxplot',
    component: Boxplot,
    tags: ['autodocs'],
    parameters: {
        docs: {
            description: {
                component: `A box plot compares distributions across categories. Each box shows the middle half of the values, with a line at the median. Whiskers show the lower and upper bounds, and dots mark outliers.

Boxplot is not included in \`@gravity-ui/charts\`. Install \`@gravity-ui/charts-boxplot\` and pass \`plugins={[boxplotPlugin]}\` to \`Chart\`.

Supply the quartiles, median, whisker endpoints and any outliers for each category.`,
            },
        },
    },
};

export default meta;

type Story = StoryObj<typeof Boxplot>;

export const Basic: Story = {
    args: {data: boxplotBasicData},
};

export const Grouped: Story = {
    args: {data: boxplotGroupedData},
};

export const Customization: Story = {
    args: {
        data: {
            ...boxplotFactionData,
            series: {
                options: {
                    boxplot: {
                        borderRadius: 6,
                        borderWidth: 2,
                        median: {lineWidth: 3, lineColor: '#AC406C'},
                        whiskers: {lineWidth: 2, capWidth: '70%'},
                        outliers: {marker: {radius: 5, symbol: 'diamond', color: '#AC406C'}},
                    },
                },
                data: boxplotFactionData.series.data,
            },
        },
    },
};

const whiskerLabels = new Map([
    ['Castle', 'Angel'],
    ['Rampart', 'Silver Pegasus'],
    ['Stronghold', 'Thunderbird'],
]);

export const DataLabels: Story = {
    parameters: {
        docs: {
            description: {
                story: 'Labels identify selected creatures whose speed matches the upper whisker.',
            },
        },
    },
    args: {
        data: {
            ...boxplotFactionData,
            series: {
                data: [
                    {
                        ...boxplotFactionData.series.data[0],
                        dataLabels: {enabled: true},
                        data: boxplotFactionData.series.data[0].data.map((point) => ({
                            ...point,
                            label: whiskerLabels.get(String(point.x)),
                        })),
                    },
                ],
            },
        },
    },
};
