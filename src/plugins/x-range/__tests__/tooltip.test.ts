import {scaleOrdinal} from 'd3-scale';

import type {PreparedLegend} from '~core/series/types';

import type {ChartNumberFormat, ValueFormat, XRangeSeries} from '../../../types';
import {xRangePlugin} from '../index';

async function prepareTooltipRange(
    tooltip?: XRangeSeries['tooltip'],
    chartNumberFormat?: ChartNumberFormat,
) {
    const raw: XRangeSeries = {
        type: 'x-range',
        name: 'Series',
        data: [{x0: 1234.56, x1: 2469.12, y: 0}],
        tooltip,
    };
    const config = JSON.stringify(raw);
    const [series] = await xRangePlugin.series.prepare({
        series: [raw],
        colorScale: scaleOrdinal<string, string>().range(['#000']),
        colors: [],
        legend: {enabled: false} as PreparedLegend,
        xAxis: {type: 'linear'},
        chartNumberFormat,
    });
    expect(JSON.stringify(raw)).toBe(config);

    const rows = xRangePlugin.tooltip?.rows;
    const cell = Array.isArray(rows)
        ? rows[0].cells.find((item) => item.id === 'value')
        : undefined;
    const formatValue = cell?.formatValue;
    if (typeof cell?.source !== 'function' || !formatValue) {
        throw new Error('The x-range value cell has no source and formatValue functions');
    }

    const item = {data: raw.data[0], series};
    const value = cell.source({item});

    return {
        series,
        value,
        format: (format: ValueFormat) => formatValue({item, value, format}),
    };
}

// Russian digit groups are separated with no-break spaces.
function normalizeSpaces(text: unknown) {
    return String(text).replace(/\s/g, ' ');
}

describe('x-range tooltip range', () => {
    test('keeps the format inferred from the X axis apart from the series format', async () => {
        const {series} = await prepareTooltipRange();

        expect(series.tooltip?.valueFormat).toBeUndefined();
        expect(series.defaultTooltipValueFormat).toEqual({type: 'number'});
    });

    test('formats both ends with the format the tooltip resolves', async () => {
        const {format} = await prepareTooltipRange();

        expect(format({type: 'number', lang: 'en'})).toBe('1,234.56 — 2,469.12');
    });

    test.each<{name: string; tooltip?: XRangeSeries['tooltip']; value: string}>([
        {name: 'the inferred format', tooltip: undefined, value: '1 234,56 — 2 469,12'},
        {
            name: 'the series format',
            tooltip: {valueFormat: {type: 'number', precision: 1}},
            value: '1 234,6 — 2 469,1',
        },
    ])('gives custom row renderers the range in $name', async ({tooltip, value}) => {
        const prepared = await prepareTooltipRange(tooltip);

        expect(normalizeSpaces(prepared.value)).toBe(value);
    });

    test('gives custom row renderers the range in the chart language', async () => {
        const prepared = await prepareTooltipRange(undefined, {lang: 'en'});

        expect(prepared.value).toBe('1,234.56 — 2,469.12');
    });
});
