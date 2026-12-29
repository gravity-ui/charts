import {builtInSeriesRegistry as registry} from '~core/series/seriesRegistry';
import {validateData} from '~core/validation';

import {CHART_ERROR_CODE} from '../../../libs';
import type {ChartData} from '../../../types';

function config(opacity: unknown): ChartData {
    return {
        series: {
            data: [{type: 'area', name: 'Sales', data: [{x: 0, y: 1}]}],
            options: {area: {opacity: opacity as number}},
        },
    };
}

describe('series.options.area.opacity', () => {
    test.each([undefined, 0, 0.4, 1])('accepts %s', (opacity) => {
        expect(() => validateData(config(opacity), registry)).not.toThrow();
    });

    test.each([-0.1, 1.1, NaN, Infinity, -Infinity, null, '0.4'])('rejects %s', (opacity) => {
        expect(() => validateData(config(opacity), registry)).toThrow(
            expect.objectContaining({code: CHART_ERROR_CODE.INVALID_DATA}),
        );
    });
});
