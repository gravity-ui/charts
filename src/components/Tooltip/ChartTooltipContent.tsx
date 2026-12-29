import React from 'react';

import isNil from 'es-toolkit/compat/isNil';

import type {
    ChartDataWithPlugins,
    ChartPlugin,
    InheritedPlugins,
    PluginChunk,
} from '~core/series/external';
import {resolveSeriesNumberFormats} from '~core/series/prepareSeries';
import {createSeriesRegistry} from '~core/series/seriesRegistry';

import type {
    ChartFormats,
    ChartNumberFormat,
    ChartTooltip,
    ChartTooltipRendererArgs,
    ChartXAxis,
    ChartYAxis,
    TooltipDataChunk,
} from '../../types';
import {SeriesRegistryContext} from '../SeriesRegistryContext';

import {DefaultTooltipContent} from './DefaultTooltipContent';
import type {HoveredValue} from './DefaultTooltipContent/utils';

export interface ChartTooltipContentProps {
    hovered?: TooltipDataChunk[];
    pinned?: boolean;
    renderer?: ChartTooltip['renderer'];
    rows?: ChartTooltip['rows'];
    rowRenderer?: ChartTooltip['rowRenderer'];
    valueFormat?: ChartTooltip['valueFormat'];
    headerFormat?: ChartTooltip['headerFormat'];
    hoveredPlotBands?: ChartTooltipRendererArgs['hoveredPlotBands'];
    hoveredPlotLines?: ChartTooltipRendererArgs['hoveredPlotLines'];
    hoveredPlotShapes?: ChartTooltipRendererArgs['hoveredPlotShapes'];
    totals?: ChartTooltip['totals'];
    xAxis?: ChartXAxis | null;
    yAxis?: ChartYAxis;
    /** All Y axes. Takes precedence over yAxis when resolving series values. */
    yAxes?: ChartYAxis[];
    /**
     * Chart-level formatting defaults: they apply to the formats of the tooltip that do not set
     * the option themselves. The tooltip renderer args carry the chart's `formats`.
     */
    formats?: ChartFormats;
    qa?: string;
}

interface TooltipContentProps extends ChartTooltipContentProps {
    hoveredValues?: HoveredValue[];
}

// Internal entry point receives prepared values explicitly. Public consumers resolve
// their own values from the axes supplied in ChartTooltipContentProps.
export const TooltipContent = React.memo((props: TooltipContentProps) => {
    const {
        hovered,
        hoveredPlotBands,
        hoveredPlotLines,
        hoveredPlotShapes,
        xAxis,
        yAxis,
        yAxes,
        hoveredValues,
        renderer,
        rows,
        rowRenderer,
        valueFormat,
        headerFormat,
        totals,
        formats,
        pinned,
        qa,
    } = props;

    if (!hovered) {
        return null;
    }

    const firstYAxis = yAxis ?? yAxes?.[0];
    const customTooltip = renderer?.({
        headerFormat,
        // No key without a value: spread args must not unset a `valueFormat` prop set before them.
        ...(valueFormat === undefined ? {} : {valueFormat}),
        hovered,
        hoveredPlotBands,
        hoveredPlotLines,
        hoveredPlotShapes,
        xAxis,
        yAxis: firstYAxis,
        yAxes,
        formats,
    }) as React.ReactElement | null | undefined;

    return isNil(customTooltip) ? (
        <DefaultTooltipContent
            hovered={hovered}
            pinned={pinned}
            rows={rows}
            rowRenderer={rowRenderer}
            totals={totals}
            valueFormat={valueFormat}
            headerFormat={headerFormat}
            xAxis={xAxis}
            yAxis={firstYAxis}
            yAxes={yAxes}
            hoveredValues={hoveredValues}
            formats={formats}
            qa={qa}
        />
    ) : (
        customTooltip
    );
});

TooltipContent.displayName = 'TooltipContent';

function resolveChunkNumberFormats<T extends TooltipDataChunk>(
    chunk: T,
    numberFormat: ChartNumberFormat | undefined,
): T {
    const series = resolveSeriesNumberFormats(chunk.series, numberFormat);
    return series === chunk.series ? chunk : {...chunk, series};
}

// Fills the chart's language into the series formats of the chunks, as chart preparation does.
// Chunks with nothing to fill, such as those of a chart, keep their identity.
function resolveHoveredNumberFormats(
    hovered: TooltipDataChunk[] | undefined,
    numberFormat: ChartNumberFormat | undefined,
) {
    if (!hovered) {
        return hovered;
    }

    const resolved = hovered.map((chunk) => resolveChunkNumberFormats(chunk, numberFormat));
    return resolved.some((chunk, index) => chunk !== hovered[index]) ? resolved : hovered;
}

type PluginTooltipProps<P extends readonly ChartPlugin[]> = Omit<
    ChartTooltipContentProps,
    'hovered' | 'renderer' | 'rows' | 'rowRenderer' | 'totals'
> &
    Pick<
        NonNullable<ChartDataWithPlugins<NoInfer<P>>['tooltip']>,
        'renderer' | 'rows' | 'rowRenderer' | 'totals'
    > & {
        hovered?: PluginChunk<NoInfer<P>>[];
    } & ({plugins: P} | (InheritedPlugins<P> & {plugins?: never}));

interface TooltipComponent extends React.NamedExoticComponent<ChartTooltipContentProps> {
    <const P extends readonly ChartPlugin[]>(props: PluginTooltipProps<P>): React.ReactNode;
    (props: ChartTooltipContentProps): React.ReactNode;
}

export const ChartTooltipContent = React.memo(
    ({plugins, ...props}: ChartTooltipContentProps & {plugins?: readonly ChartPlugin[]}) => {
        const numberFormat = props.formats?.number;
        const inherited = React.useContext(SeriesRegistryContext);
        const registry = React.useMemo(
            () => (plugins ? createSeriesRegistry(plugins) : inherited),
            [plugins, inherited],
        );
        const hovered = React.useMemo(
            () => resolveHoveredNumberFormats(props.hovered, numberFormat),
            [props.hovered, numberFormat],
        );

        return (
            <SeriesRegistryContext.Provider value={registry}>
                <TooltipContent
                    {...props}
                    hovered={hovered}
                    yAxes={props.yAxes ?? (props.yAxis ? [props.yAxis] : undefined)}
                    hoveredValues={undefined}
                />
            </SeriesRegistryContext.Provider>
        );
    },
) as TooltipComponent;

ChartTooltipContent.displayName = 'ChartTooltipContent';
