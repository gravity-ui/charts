import type {AxisPaddingPoint, PrepareAxisPaddingArgs} from '~core/scales/axis-padding';

import {collectMarkerPadding} from '../marker-axis-padding';

import {projectAreaData} from './prepare-data';
import type {PreparedAreaSeries} from './prepared-series';
import {createAreaCategoryXProjector} from './projection';
import type {AreaPluginOptions} from './types';

export function getAreaAxisPadding(
    args: PrepareAxisPaddingArgs<PreparedAreaSeries, AreaPluginOptions>,
): AxisPaddingPoint[] {
    const projected = projectAreaData({
        ...args,
        series: args.series,
        isOutsideBounds: () => false,
        projectX: createAreaCategoryXProjector(args),
    });
    return collectMarkerPadding(args, projected);
}
