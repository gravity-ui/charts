import {barXPlugin} from '../../../plugins/bar-x';
import {linePlugin} from '../../../plugins/line';
import type {LineTooltipChunk} from '../../../plugins/line/types';
import type {GetTooltipValueArgs} from '../plugin';
import {registerSeriesPlugin} from '../seriesRegistry';

export function checkShapeTypesAtRegistration() {
    registerSeriesPlugin(barXPlugin);

    registerSeriesPlugin({
        ...barXPlugin,
        tooltip: {
            ...barXPlugin.tooltip,
            // @ts-expect-error The tooltip receives the shapes prepared by the bar plugin.
            prepareData: linePlugin.tooltip.prepareData,
        },
    });

    registerSeriesPlugin({
        ...barXPlugin,
        interaction: {
            ...barXPlugin.interaction,
            // @ts-expect-error Nearest-point lookup receives the shapes prepared by the bar plugin.
            prepareNearestData: linePlugin.interaction.prepareNearestData,
        },
    });
}

export function checkDisplayTypesAtRegistration() {
    registerSeriesPlugin({
        ...linePlugin,
        tooltip: {
            ...linePlugin.tooltip,
            // @ts-expect-error ChartTooltipContent also calls this hook with public chunks.
            getValue: ({item}: GetTooltipValueArgs<LineTooltipChunk>) => item.series.lineWidth,
        },
    });
}
