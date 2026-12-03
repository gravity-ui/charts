import get from 'es-toolkit/compat/get';

import {DEFAULT_DATALABELS_STYLE} from '~core/constants';
import type {PrepareSeriesArgs} from '~core/series/plugin';
import {getSeriesStackId, prepareLegendSymbol} from '~core/series/utils';
import {getDefaultValueFormat} from '~core/tooltip/utils';
import {getUniqId, isPointDataLabelEnabled} from '~core/utils';
import {getFormattedValue} from '~core/utils/format';
import {hasOutsideOnlyPlacement} from '~core/utils/rect-label-placement';
import {withSourcePoint} from '~core/utils/source-point';
import {createLabelMeasurer} from '~core/utils/text';

import type {BarYSeries, BarYSeriesData} from '../../types';
import {resolveBarLabelPlacement} from '../bar-label-placement';
import {resolveStackBarSizing} from '../bar-sizing';

import {barYDefaults} from './defaults';
import type {MeasuredBarYLabel, PreparedBarYSeries} from './prepared-series';

const DEFAULT_LABEL_PADDING = 7;

function prepareSeriesData(series: BarYSeries): BarYSeriesData[] {
    const nullMode = series.nullMode ?? 'skip';
    const data = series.data;
    switch (nullMode) {
        case 'zero':
            return data.map((p) => withSourcePoint(p, {...p, x: p.x ?? 0}));
        case 'skip':
        default:
            return data;
    }
}

async function prepareDataLabels(
    series: BarYSeries,
    points: BarYSeriesData[],
    measureLabel: ReturnType<typeof createLabelMeasurer>,
): Promise<PreparedBarYSeries['dataLabels']> {
    const enabled = get(series, 'dataLabels.enabled', false);
    const style = Object.assign({}, DEFAULT_DATALABELS_STYLE, series.dataLabels?.style);
    const html = get(series, 'dataLabels.html', false);
    const placement = resolveBarLabelPlacement(series.dataLabels?.placement);
    const inside = series.stacking === 'percent';
    const padding =
        enabled || placement !== undefined
            ? (series.dataLabels?.padding ?? DEFAULT_LABEL_PADDING)
            : 0;
    // Measure outside-only labels before scale fitting. Adaptive labels use the available space.
    let measured: Map<BarYSeriesData, MeasuredBarYLabel> | undefined;
    if (!inside && (placement === undefined || hasOutsideOnlyPlacement(placement))) {
        const labelSeries = {dataLabels: {enabled}};
        for (const data of points) {
            if (data.x === null || !isPointDataLabelEnabled({data, series: labelSeries})) continue;
            const content = getFormattedValue({
                value: data.label ?? data.x,
                format: series.dataLabels?.format,
                context: {data, percentage: undefined},
            });
            const {width, height, hangingOffset} = await measureLabel(content, style, html);
            (measured ??= new Map()).set(data, {content, width, height, hangingOffset});
        }
    }

    return {
        enabled,
        inside,
        placement,
        placementFallback: series.dataLabels?.placementFallback ?? 'show',
        style,
        measured,
        html,
        format: series.dataLabels?.format,
        allowOverlap: series.dataLabels?.allowOverlap ?? false,
        padding,
    };
}

export async function prepareBarYSeries(args: PrepareSeriesArgs<BarYSeries>) {
    const {colorScale, series: seriesList, seriesOptions, legend, xAxis} = args;
    const measureLabel = createLabelMeasurer();

    const preparedSeries = await Promise.all(
        seriesList.map<Promise<Omit<PreparedBarYSeries, 'stackBarPadding' | 'stackBarMaxWidth'>>>(
            async (series) => {
                const name = series.name || '';
                const color = series.color || colorScale(name);
                const opacity = series.opacity ?? seriesOptions?.['bar-y']?.opacity ?? 1;
                const data = prepareSeriesData(series);

                return {
                    type: series.type,
                    color,
                    opacity,
                    name,
                    id: getUniqId(),
                    visible: get(series, 'visible', true),
                    legend: {
                        enabled: get(series, 'legend.enabled', legend.enabled),
                        symbol: {...prepareLegendSymbol(series), opacity},
                        groupId: series.legend?.groupId ?? getUniqId(),
                        source: series.legend,
                        itemText: series.legend?.itemText ?? name,
                    },
                    data,
                    stacking: series.stacking,
                    grouping: series.grouping ?? true,
                    barPadding:
                        series.barPadding ??
                        get(seriesOptions, 'bar-y.barPadding', barYDefaults.barPadding),
                    barMaxWidth:
                        series.barMaxWidth ??
                        get(seriesOptions, 'bar-y.barMaxWidth', barYDefaults.barMaxWidth),
                    stackLabels: series.stackLabels,
                    // Non-stacked overlays need independent domains even with a stackId.
                    stackId: getSeriesStackId(series),
                    resolvedStackId:
                        series.grouping === false && !series.stacking ? getUniqId() : undefined,
                    valueAxis: 'x',
                    dataLabels: await prepareDataLabels(series, data, measureLabel),
                    cursor: get(series, 'cursor', null),
                    borderRadius:
                        series.borderRadius ?? seriesOptions?.['bar-y']?.borderRadius ?? 0,
                    borderWidth: series.borderWidth ?? seriesOptions?.['bar-y']?.borderWidth ?? 0,
                    borderColor:
                        series.borderColor ??
                        seriesOptions?.['bar-y']?.borderColor ??
                        'var(--gcharts-shape-border-color)',
                    tooltip: {
                        ...series.tooltip,
                        valueFormat:
                            series.tooltip?.valueFormat ??
                            getDefaultValueFormat({axis: xAxis ?? undefined}),
                    },
                    custom: series.custom,
                };
            },
        ),
    );

    return resolveStackBarSizing(preparedSeries, getSeriesStackId);
}
