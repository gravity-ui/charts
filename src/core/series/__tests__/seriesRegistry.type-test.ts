import {areaPlugin} from '../../../plugins/area';
import {barXPlugin} from '../../../plugins/bar-x';
import {linePlugin} from '../../../plugins/line';
import type {LineTooltipChunk} from '../../../plugins/line/types';
import {scatterPlugin} from '../../../plugins/scatter';
import type {PreparedScatterShapeData} from '../../../plugins/scatter/types';
import type {InteractionElementsArgs} from '../../utils/chart-interaction';
import type {GetTooltipValueArgs} from '../plugin';
import {registerSeriesPlugin} from '../seriesRegistry';

export function checkShapeTypesAtRegistration() {
    registerSeriesPlugin(barXPlugin);

    registerSeriesPlugin({
        ...linePlugin,
        layers: {
            ...linePlugin.layers,
            // @ts-expect-error The renderer must accept the prepared line geometry.
            render: barXPlugin.layers.render,
        },
    });

    registerSeriesPlugin({
        ...linePlugin,
        interaction: {
            ...linePlugin.interaction,
            // @ts-expect-error Target lookup must accept the prepared line geometry.
            getTargetElements: areaPlugin.interaction.getTargetElements,
        },
    });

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

export function checkGroupTypesAtRegistration() {
    function getTargetsForGroupOnly(args: InteractionElementsArgs<PreparedScatterShapeData>) {
        return args.renderData.shapes.length
            ? scatterPlugin.interaction.getTargetElements(args)
            : [];
    }

    registerSeriesPlugin({
        ...scatterPlugin,
        interaction: {
            ...scatterPlugin.interaction,
            // @ts-expect-error Preparation can return an empty array as well as a shape group.
            getTargetElements: getTargetsForGroupOnly,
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
