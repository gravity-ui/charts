import {scaleOrdinal} from 'd3-scale';

import type {PreparedLegend} from '~core/series/types';

import type {ChartNumberFormat, XRangeSeries} from '../../../types';
import {xRangePlugin} from '../index';

async function getTooltipRange(args: {
    chartNumberFormat?: ChartNumberFormat;
    tooltip?: XRangeSeries['tooltip'];
}) {
    const raw: XRangeSeries = {
        type: 'x-range',
        name: 'Series',
        data: [{x0: 1234.56, x1: 2469.12, y: 0}],
        tooltip: args.tooltip,
    };
    const config = JSON.stringify(raw);
    const [series] = await xRangePlugin.series.prepare({
        series: [raw],
        colorScale: scaleOrdinal<string, string>().range(['#000']),
        colors: [],
        legend: {enabled: false} as PreparedLegend,
        xAxis: {type: 'linear'},
        chartNumberFormat: args.chartNumberFormat,
    });
    expect(JSON.stringify(raw)).toBe(config);

    const rows = xRangePlugin.tooltip?.rows;
    const cell = Array.isArray(rows)
        ? rows[0].cells.find((item) => item.id === 'value')
        : undefined;
    if (typeof cell?.source !== 'function') {
        throw new Error('The x-range value cell has no source function');
    }

    return cell.source({item: {data: raw.data[0], series}});
}

describe('x-range tooltip range', () => {
    test.each([
        {name: 'Russian by default', chartNumberFormat: undefined, range: '1 234,56 — 2 469,12'},
        {name: 'the chart language', chartNumberFormat: {lang: 'en'}, range: '1,234.56 — 2,469.12'},
    ])('formats the default number format in $name', async ({chartNumberFormat, range}) => {
        const value = await getTooltipRange({chartNumberFormat});

        // Russian digit groups are separated with no-break spaces.
        expect(String(value).replace(/\s/g, ' ')).toBe(range);
    });

    test('keeps the language of the series value format over the chart language', async () => {
        const value = await getTooltipRange({
            chartNumberFormat: {lang: 'en'},
            tooltip: {valueFormat: {type: 'number', lang: 'ru'}},
        });

        expect(String(value).replace(/\s/g, ' ')).toBe('1 234,56 — 2 469,12');
    });
});
