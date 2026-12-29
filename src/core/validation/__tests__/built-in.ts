import {builtInSeriesRegistry} from '~core/series/seriesRegistry';
import type {ChartData} from '~core/types';

import * as validation from '..';

export function validateData(data: ChartData | undefined) {
    validation.validateData(data, builtInSeriesRegistry);
}
