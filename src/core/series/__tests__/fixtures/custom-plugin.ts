import {select} from 'd3-selection';

import {CHART_ERROR_CODE, ChartError} from '../../../../libs';
import type {SeriesShapeGroup} from '../../../shapes/types';
import type {BaseSeries, BaseSeriesLegend, ChartInteractionItem} from '../../../types';
import {getInteractionElements} from '../../../utils/chart-interaction';
import {getUniqId} from '../../../utils/misc';
import type {GetTooltipDataResult} from '../../../utils/tooltip-helpers';
import type {
    PrepareShapeDataArgs,
    PrepareShapeDataResult,
    SeriesPlugin,
    SeriesPluginInteraction,
    SeriesPluginTypes,
} from '../../plugin';
import {getSeriesPlugin, registerSeriesPlugin} from '../../seriesRegistry';
import type {BasePreparedSeries, PreparedSeries} from '../../types';
import {prepareLegendSymbol} from '../../utils';

export interface Sample {
    at: number;
    amount: number;
    caption: string;
}

export interface SampleSeries extends BaseSeries {
    type: 'sample';
    data: Sample[];
    name?: string;
    legend?: BaseSeriesLegend;
}

interface PreparedSampleSeries extends BasePreparedSeries {
    type: 'sample';
    data: Sample[];
}

interface SampleShape {
    series: PreparedSampleSeries;
    point: Sample;
    x: number;
    y: number;
}

interface SampleChunk {
    series: PreparedSampleSeries;
    data: Sample;
    caption: string;
}

interface SampleTypes extends SeriesPluginTypes {
    raw: SampleSeries;
    prepared: PreparedSampleSeries;
    shape: SampleShape;
    shapeGroup: SeriesShapeGroup<SampleShape>;
    options: {sample?: {offset?: number}};
}

interface SamplePluginTypes extends SampleTypes {
    tooltipChunk: SampleChunk;
    formatContext: {value: unknown; caption: string};
}

/** Contract fixture using common metadata and otherwise independent plugin-owned data. */
export const sampleShapesPlugin = {
    type: 'sample',
    series: {
        optionsDefaults: {offset: 4},
        prepare: ({series, colorScale, legend}) =>
            series.map((s) => {
                const name = s.name ?? 'Samples';
                return {
                    type: s.type,
                    data: s.data,
                    id: getUniqId(),
                    name,
                    color: colorScale(name),
                    visible: s.visible ?? true,
                    legend: {
                        enabled: s.legend?.enabled ?? legend.enabled,
                        groupId: s.legend?.groupId ?? getUniqId(),
                        itemText: s.legend?.itemText ?? name,
                        source: s.legend,
                        symbol: prepareLegendSymbol({}),
                    },
                    cursor: s.cursor ?? null,
                    tooltip: s.tooltip,
                    custom: s.custom,
                };
            }),
    },
    layers: {
        prepareData: ({
            series,
            seriesOptions,
        }): PrepareShapeDataResult<SeriesShapeGroup<SampleShape>> => {
            const offset = seriesOptions.sample?.offset ?? 0;
            return {
                renderData: {
                    shapes: series.flatMap((s) =>
                        s.data.map((point) => ({
                            point,
                            series: s,
                            x: point.at + offset,
                            y: point.amount,
                        })),
                    ),
                    htmlLabels: [],
                    markers: [],
                    annotations: [],
                    getHoverMarkers: () => [],
                },
            };
        },
        render: ({plot, renderData}) => {
            if (Array.isArray(renderData)) return undefined;
            select(plot)
                .selectAll<SVGCircleElement, SampleShape>('circle')
                .data(renderData.shapes)
                .join('circle')
                .attr('cx', (shape) => shape.x)
                .attr('cy', (shape) => shape.y)
                .attr('r', 1)
                .attr('fill', (shape) => shape.series.color);
            return () => plot.replaceChildren();
        },
    },
} satisfies SeriesPlugin<SampleTypes>;

export const samplePlugin = {
    ...sampleShapesPlugin,
    series: {
        ...sampleShapesPlugin.series,
        validate: ({series}) => {
            if (
                series.data.some(
                    (sample) => !Number.isFinite(sample.at) || !Number.isFinite(sample.amount),
                )
            ) {
                throw new ChartError({
                    code: CHART_ERROR_CODE.INVALID_DATA,
                    message: 'Sample positions must be finite',
                });
            }
        },
    },
    layers: {
        ...sampleShapesPlugin.layers,
        getKey: ({seriesKey}) => seriesKey,
    },
    interaction: {
        prepareNearestData: ({data}) =>
            data.map((p) => ({position: [p.x, p.y], item: {series: p.series, point: p.point}})),
        getTargetElements: ({plot}) =>
            getInteractionElements(plot, 'circle', (lookup: SampleShape) => ({
                series: lookup.series,
                point: lookup.point,
            })),
        getClosestItem: ({series, data}) => ({series, point: data}),
    },
    tooltip: {
        prepareData: ({data, position, measureDistance}): GetTooltipDataResult<SampleChunk> => {
            let nearest: SampleShape | undefined;
            let distance = Infinity;
            for (const lookup of data) {
                const current = Math.hypot(lookup.x - position[0], lookup.y - position[1]);
                if (current < distance) {
                    nearest = lookup;
                    distance = current;
                }
            }
            return {
                chunks: nearest
                    ? [
                          {
                              series: nearest.series,
                              data: nearest.point,
                              caption: nearest.point.caption,
                              closest: true,
                              distance: measureDistance ? Math.max(0, distance - 1) : undefined,
                          },
                      ]
                    : [],
            };
        },
        getValue: ({item}) => item.data.amount,
        header: {getValue: ({item}) => item.data.at, axis: 'x'},
        getValueFormatContext: (item) => ({caption: item.caption}),
        rows: (chunk) => [
            {
                id: chunk.caption,
                cells: [
                    {
                        id: 'value',
                        source: ({item}) => item.data.amount,
                        formatValue: ({item}) => item.caption,
                    },
                ],
            },
        ],
    },
} satisfies SeriesPlugin<SamplePluginTypes>;

// These compile-time checks must fail if a hook loses its associated payload type.
export function checkAssociatedTypes(
    group: SeriesShapeGroup<SampleShape>,
    lookup: SampleShape,
    args: Parameters<SeriesPlugin<SamplePluginTypes>['layers']['prepareData']>[0],
    defaultArgs: PrepareShapeDataArgs<PreparedSampleSeries>,
) {
    // @ts-expect-error The renderer requires the group, with shared metadata.
    const renderData: Parameters<typeof samplePlugin.layers.render>[0]['renderData'] = [lookup];
    // @ts-expect-error Tooltip lookup receives the shapes from the group.
    const tooltipData: Parameters<typeof samplePlugin.tooltip.prepareData>[0]['data'] = [group];
    // @ts-expect-error Core requires metadata even for a plugin without a visible legend.
    const prepared: SeriesPluginTypes['prepared'] = {type: 'sample'};
    // @ts-expect-error Returning both strategies duplicates the selected sample.
    const tooltipResult: ReturnType<typeof samplePlugin.tooltip.prepareData> = {
        chunks: [],
        xLookupPoints: [],
    };
    type XLookupPoint = NonNullable<
        ReturnType<typeof samplePlugin.tooltip.prepareData>['xLookupPoints']
    >[number];
    const incompletePoint = {
        series: lookup.series,
        data: lookup.point,
        x: lookup.x,
        y0: lookup.y,
        y1: lookup.y,
    };
    // @ts-expect-error X lookup points must carry the chunk's formatter context too.
    const missingContext: XLookupPoint = incompletePoint;
    // @ts-expect-error A plugin's options do not expose unrelated built-in namespaces.
    const unrelatedOptions = args.seriesOptions.line;
    // @ts-expect-error Other plugins' prepared data stays opaque without allPrepared.
    const otherData = args.allSeries?.[0].data;
    registerSeriesPlugin({
        ...sampleShapesPlugin,
        series: {
            ...sampleShapesPlugin.series,
            // @ts-expect-error Registration must enforce metadata without a separate satisfies check.
            prepare: () => [{type: 'sample'}],
        },
    });
    registerSeriesPlugin({
        ...sampleShapesPlugin,
        series: {
            ...sampleShapesPlugin.series,
            // @ts-expect-error Registration must not infer any and accept raw series as prepared output.
            prepare: ({series}) => series,
        },
    });
    const invalidChunk: NonNullable<SeriesPluginTypes['tooltipChunk']> = {
        data: lookup.point,
        // @ts-expect-error Custom chunks must retain the series identity used by core.
        series: {type: 'sample'},
    };
    // @ts-expect-error Standalone hook arguments do not expose built-in option namespaces by default.
    const builtinOptions = defaultArgs.seriesOptions.line;
    const tooltip: NonNullable<
        SeriesPlugin<
            SampleTypes & {
                tooltipChunk: NonNullable<SeriesPluginTypes['tooltipChunk']>;
            }
        >['tooltip']
    > = {
        prepareData: () => ({
            // @ts-expect-error Even a broadly declared chunk must belong to this plugin's raw type.
            chunks: [{data: lookup.point, series: {...lookup.series, type: 'line'}}],
        }),
        rows: [],
    };
    // Optional capabilities retain custom series types without joining built-in unions.
    const capabilities = {
        axes: {
            x: {
                getData: ({series}) => ({
                    values: series.flatMap((s) => s.data.map((p) => p.at)),
                }),
            },
        },
        zoom: {
            types: ['x'],
            filterData: ({series, seriesGroup = [series]}) => ({
                data: seriesGroup.some((peer) => peer.legend.enabled) ? series.data : [],
            }),
        },
        layers: {
            ...sampleShapesPlugin.layers,
            prepareGradientGeometry: ({series}) =>
                series.map((s) => ({id: s.id, points: [], strokeBBox: null})),
        },
    } satisfies Pick<SeriesPlugin<SamplePluginTypes>, 'axes' | 'zoom' | 'layers'>;
    return {
        renderData,
        tooltipData,
        prepared,
        tooltipResult,
        missingContext,
        unrelatedOptions,
        otherData,
        capabilities,
        invalidChunk,
        builtinOptions,
        tooltip,
    };
}

// Without an explicit type map, interaction results still accept opaque object points.
export function checkDefaultInteractionTypes(item: ChartInteractionItem) {
    const interaction: SeriesPluginInteraction = {
        prepareNearestData: () => [{position: [0, 0], item}],
        getTargetElements: () => [],
        getClosestItem: () => item,
    };
    return interaction;
}

// Registration keeps the chart's input and output types available to core.
export async function checkRegisteredSeriesPreparation(
    args: Parameters<ReturnType<typeof getSeriesPlugin>['series']['prepare']>[0],
) {
    const {series} = getSeriesPlugin('line');
    // @ts-expect-error Raw inputs are chart series, even after registry lookup.
    await series.prepare({...args, series: [123]});
    const prepared = await series.prepare(args);
    // @ts-expect-error Prepared data retains its type at the registry boundary.
    const invalid: typeof prepared = [123];
    return {prepared: prepared satisfies PreparedSeries[], invalid};
}
