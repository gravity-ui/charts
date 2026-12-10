import {barXPlugin} from '../../../plugins/bar-x';
import {linePlugin} from '../../../plugins/line';
import type {PreparedLineSeries} from '../../../plugins/line/prepared-series';
import type {LineSeries} from '../../../plugins/line/public-types';
import type {LineTooltipChunk, PreparedLineData} from '../../../plugins/line/types';
import {sankeyPlugin} from '../../../plugins/sankey';
import {scatterPlugin} from '../../../plugins/scatter';
import type {PreparedScatterShapeData} from '../../../plugins/scatter/types';
import type {InteractionElementsArgs} from '../../utils/chart-interaction';
import type {GetTooltipValueArgs, PrepareSeriesArgs, SeriesPlugin} from '../plugin';
import {defineSeriesPlugin, registerSeriesPlugin} from '../seriesRegistry';

export function checkBuiltInPluginOptions(
    prepare: Parameters<typeof linePlugin.series.prepare>[0],
    prepareData: Parameters<typeof linePlugin.layers.prepareData>[0],
    render: Parameters<typeof linePlugin.layers.render>[0],
    renderSankey: Parameters<typeof sankeyPlugin.layers.render>[0],
) {
    return [
        prepare.seriesOptions?.line?.lineWidth,
        prepareData.seriesOptions.line?.annotation,
        render.seriesOptions.line?.states,
        // @ts-expect-error Raw series preparation can only read line options.
        prepare.seriesOptions?.area,
        // @ts-expect-error Layer preparation can only read line options.
        prepareData.seriesOptions.area,
        // @ts-expect-error Rendering can only read line options.
        render.seriesOptions.area,
        // @ts-expect-error Sankey has no chart-level options namespace.
        renderSankey.seriesOptions.line,
    ];
}

interface LineTypes {
    raw: LineSeries;
    prepared: PreparedLineSeries;
    shape: PreparedLineData;
}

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
        series: {
            ...linePlugin.series,
            // @ts-expect-error Preparation must read line config and produce prepared line series.
            prepare: barXPlugin.series.prepare,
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

export function checkChunkTypesAtRegistration() {
    registerSeriesPlugin({
        ...linePlugin,
        tooltip: {
            ...linePlugin.tooltip,
            // @ts-expect-error Tooltip lookup must produce chunks owned by the line plugin.
            prepareData: () => ({chunks: [{series: {type: 'bar-x'}, data: {x: 1, y: 1}}]}),
        },
    });
    registerSeriesPlugin({
        ...linePlugin,
        interaction: {
            ...linePlugin.interaction,
            // @ts-expect-error Closest-point conversion receives the line plugin's chunk.
            getClosestItem: sankeyPlugin.interaction.getClosestItem,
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

export function checkOptionsAndPeersAtDefinition() {
    const lineDefinition = {
        ...linePlugin,
        series: {...linePlugin.series, optionsDefaults: undefined},
    };
    defineSeriesPlugin<LineTypes & {options: {line?: {lineWidth?: number}}}>()(lineDefinition);

    interface StringWidthTypes extends LineTypes {
        options: {line?: {lineWidth?: string}};
    }
    const stringWidthLine = {
        type: 'line',
        series: {
            optionsDefaults: {lineWidth: 'wide'},
            prepare: ({series, legend, colorScale, colors}: PrepareSeriesArgs<LineSeries>) =>
                linePlugin.series.prepare({series, legend, colorScale, colors}),
        },
        layers: {
            prepareData: () => ({renderData: []}),
            render: () => undefined,
        },
    } satisfies SeriesPlugin<StringWidthTypes>;
    // @ts-expect-error The public line width does not accept a string.
    defineSeriesPlugin<StringWidthTypes>()(stringWidthLine);

    interface IndexedStringWidthTypes extends LineTypes {
        options: Record<string, {lineWidth?: string}>;
    }
    // @ts-expect-error A string index includes the public line namespace.
    defineSeriesPlugin<IndexedStringWidthTypes>()(stringWidthLine);

    const defineWithRequiredWidth = defineSeriesPlugin<
        LineTypes & {options: {line?: {lineWidth: number}}}
    >();
    // @ts-expect-error The public line namespace can omit its width.
    defineWithRequiredWidth(lineDefinition);

    defineSeriesPlugin<LineTypes & {allRaw: LineSeries; allPrepared: PreparedLineSeries}>()({
        ...lineDefinition,
        series: {
            ...lineDefinition.series,
            validate: ({allSeries}) => {
                // @ts-expect-error The raw series list also includes series like pie.
                return allSeries[0].interpolation;
            },
        },
        layers: {
            ...linePlugin.layers,
            prepareData: (args) => {
                // @ts-expect-error The prepared series list includes series with no marker.
                expect(args.allSeries?.[0].marker).toBeUndefined();
                return linePlugin.layers.prepareData(args);
            },
        },
    });
}
