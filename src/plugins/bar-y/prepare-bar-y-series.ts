import get from 'es-toolkit/compat/get';

import {DEFAULT_DATALABELS_STYLE} from '~core/constants';
import type {PrepareSeriesArgs} from '~core/series/plugin';
import {getSeriesStackId, prepareLegendSymbol} from '~core/series/utils';
import {getDefaultValueFormat} from '~core/tooltip/utils';
import type {ChartNumberFormat} from '~core/types';
import {getUniqId, resolveValueFormatLang} from '~core/utils';
import {withSourcePoint} from '~core/utils/source-point';

import {resolveBarLabelPlacement} from '../bar-label-placement';
import {resolveStackBarSizing} from '../bar-sizing';

import {barYDefaults} from './defaults';
import type {PreparedBarYSeries} from './prepared-series';
import type {BarYSeries, BarYSeriesData} from './public-types';
import type {BarYPluginOptions} from './types';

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

function prepareDataLabels(
    series: BarYSeries,
    chartNumberFormat: ChartNumberFormat | undefined,
): PreparedBarYSeries['dataLabels'] {
    const enabled = get(series, 'dataLabels.enabled', false);
    const style = Object.assign({}, DEFAULT_DATALABELS_STYLE, series.dataLabels?.style);
    const html = get(series, 'dataLabels.html', false);
    const placement = resolveBarLabelPlacement(series.dataLabels?.placement);
    const inside = series.stacking === 'percent';
    const padding =
        enabled || placement !== undefined
            ? (series.dataLabels?.padding ?? DEFAULT_LABEL_PADDING)
            : 0;
    return {
        enabled,
        inside,
        placement,
        placementFallback: series.dataLabels?.placementFallback ?? 'show',
        style,
        html,
        // measureBarYBounds formats the labels too, and its args carry no chart number format.
        format: resolveValueFormatLang(series.dataLabels?.format, chartNumberFormat),
        allowOverlap: series.dataLabels?.allowOverlap ?? false,
        padding,
    };
}

export function prepareBarYSeries(args: PrepareSeriesArgs<BarYSeries, BarYPluginOptions>) {
    const {colorScale, series: seriesList, seriesOptions, legend, xAxis, chartNumberFormat} = args;

    const preparedSeries = seriesList.map<
        Omit<PreparedBarYSeries, 'stackBarPadding' | 'stackBarMaxWidth'>
    >((series) => {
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
            dataLabels: prepareDataLabels(series, chartNumberFormat),
            cursor: get(series, 'cursor', null),
            borderRadius: series.borderRadius ?? seriesOptions?.['bar-y']?.borderRadius ?? 0,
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
    });

    return resolveStackBarSizing(preparedSeries, getSeriesStackId);
}
