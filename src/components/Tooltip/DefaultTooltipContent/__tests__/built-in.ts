import {builtInSeriesRegistry as registry} from '~core/series/seriesRegistry';

import * as tooltip from '../utils';

type BuiltInArgs<T extends (...args: never[]) => unknown> = Omit<Parameters<T>[0], 'registry'>;

export function getHoveredValues(args: BuiltInArgs<typeof tooltip.getHoveredValues>) {
    return tooltip.getHoveredValues({...args, registry});
}

export function getPreparedHovered(args: BuiltInArgs<typeof tooltip.getPreparedHovered>) {
    return tooltip.getPreparedHovered({...args, registry});
}

export function getMeasureValue(args: BuiltInArgs<typeof tooltip.getMeasureValue>) {
    return tooltip.getMeasureValue({...args, registry});
}
