import {group, quantileSorted} from 'd3-array';

import type {BoxplotChartData, BoxplotSeries, BoxplotSeriesData} from '@gravity-ui/charts-boxplot';

import h3Units from './h3-units.json';

const units = h3Units.filter((unit) => unit.Castle !== 'Neutral');
const byTier = group(units, (unit) => `Tier ${parseInt(String(unit.Level), 10)}`);
const byFaction = group(units, (unit) => unit.Castle);

function summarize(x: string, values: number[]): BoxplotSeriesData {
    const sorted = values.slice().sort((a, b) => a - b);
    const q1 = quantileSorted(sorted, 0.25)!;
    const median = quantileSorted(sorted, 0.5)!;
    const q3 = quantileSorted(sorted, 0.75)!;
    const fence = 1.5 * (q3 - q1);
    const inliers = sorted.filter((value) => value >= q1 - fence && value <= q3 + fence);
    const low = inliers[0];
    const high = inliers[inliers.length - 1];
    const outliers = sorted.filter((value) => value < low || value > high);

    return {x, low, q1, median, q3, high, ...(outliers.length && {outliers})};
}

function speedBy(groups: typeof byTier, title: string) {
    return {
        title: {text: title},
        xAxis: {type: 'category', categories: Array.from(groups.keys()), grid: {enabled: false}},
        yAxis: [{title: {text: 'Speed'}}],
        series: {
            data: [
                {
                    type: 'boxplot',
                    name: 'Speed',
                    data: Array.from(groups, ([x, creatures]) =>
                        summarize(
                            x,
                            creatures.map((unit) => unit.Speed),
                        ),
                    ),
                },
            ],
        },
    } satisfies BoxplotChartData;
}

export const boxplotBasicData = speedBy(byTier, 'Heroes III: Creature speed by tier');
export const boxplotFactionData = speedBy(byFaction, 'Heroes III: Creature speed by faction');

function attackSeries(upgraded: boolean): BoxplotSeries {
    return {
        type: 'boxplot',
        name: upgraded ? 'Upgraded' : 'Base',
        data: Array.from(byTier, ([x, creatures]) => {
            const values = creatures
                .filter((unit) => String(unit.Level).includes('+') === upgraded)
                .map((unit) => unit.Attack);
            return summarize(x, values);
        }),
    };
}

export const boxplotGroupedData = {
    title: {text: 'Heroes III: Attack before and after upgrades'},
    xAxis: boxplotBasicData.xAxis,
    yAxis: [{title: {text: 'Attack'}}],
    legend: {enabled: true},
    series: {
        data: [attackSeries(false), attackSeries(true)],
    },
} satisfies BoxplotChartData;
