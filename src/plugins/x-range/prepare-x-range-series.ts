import get from 'es-toolkit/compat/get';

import {DASH_STYLE, DEFAULT_DATALABELS_STYLE} from '~core/constants';
import {DEFAULT_DATALABELS_PADDING} from '~core/series/constants';
import type {PrepareSeriesArgs} from '~core/series/plugin';
import {prepareLegendSymbol} from '~core/series/utils';
import {getDefaultValueFormat} from '~core/tooltip/utils';
import {getUniqId, resolveValueFormatLang, tryGetDataCategoryValue} from '~core/utils';

import {xRangeDefaults} from './defaults';
import type {PreparedXRangeSeries} from './prepared-series';
import type {XRangeSeries, XRangeSeriesData} from './public-types';
import type {XRangePluginOptions} from './types';
import {createXRangeProjection} from './utils';

function createRowCollector({xAxis, yAxis}: PrepareSeriesArgs<XRangeSeries, XRangePluginOptions>) {
    const categories = yAxis?.[0]?.type === 'category' ? yAxis[0].categories : undefined;
    const validCategories = categories && new Set(categories);
    const project = createXRangeProjection(xAxis);

    return (data: XRangeSeriesData[]) => {
        const values = new Set<string | number>();
        for (const point of data) {
            if (project(point).width <= 0) {
                continue;
            }
            if (categories) {
                const y = tryGetDataCategoryValue({axisDirection: 'y', categories, data: point});
                if (y !== undefined && validCategories?.has(y)) {
                    values.add(y);
                }
            } else if (point.y !== undefined) {
                values.add(Number(point.y));
            }
        }
        return values;
    };
}

export function prepareXRangeSeries(
    args: PrepareSeriesArgs<XRangeSeries, XRangePluginOptions>,
): PreparedXRangeSeries[] {
    const {colorScale, series: seriesList, seriesOptions, legend, xAxis, chartNumberFormat} = args;
    const collectRows = seriesList.some((s) => s.grouping) ? createRowCollector(args) : undefined;

    return seriesList.map<PreparedXRangeSeries>((series) => {
        const name = series.name || '';
        const color = series.color || colorScale(name);

        return {
            type: series.type,
            color,
            name,
            id: getUniqId(),
            visible: get(series, 'visible', true),
            legend: {
                enabled: get(series, 'legend.enabled', legend.enabled),
                symbol: prepareLegendSymbol(series),
                groupId: series.legend?.groupId ?? getUniqId(),
                source: series.legend,
                itemText: series.legend?.itemText ?? name,
            },
            data: series.data,
            grouping: series.grouping ?? false,
            rowValues:
                series.grouping || args.yAxis?.[0]?.type !== 'category'
                    ? collectRows?.(series.data)
                    : undefined,
            groupId: series.groupId,
            barPadding:
                series.barPadding ??
                seriesOptions?.['x-range']?.barPadding ??
                xRangeDefaults.barPadding,
            opacity: series.opacity ?? null,
            borderRadius:
                series.borderRadius ??
                seriesOptions?.['x-range']?.borderRadius ??
                xRangeDefaults.borderRadius,
            borderWidth: series.borderWidth ?? seriesOptions?.['x-range']?.borderWidth ?? 0,
            borderColor:
                series.borderColor ??
                seriesOptions?.['x-range']?.borderColor ??
                'var(--gcharts-shape-border-color)',
            borderDashStyle:
                series.borderDashStyle ??
                seriesOptions?.['x-range']?.borderDashStyle ??
                DASH_STYLE.Solid,
            cursor: get(series, 'cursor', null),
            tooltip: {...series.tooltip},
            // Resolved here: the value cell `source` formats with it outside the tooltip.
            defaultTooltipValueFormat: resolveValueFormatLang(
                getDefaultValueFormat({axis: xAxis}),
                chartNumberFormat,
            ),
            dataLabels: {
                enabled: get(series, 'dataLabels.enabled', false),
                style: Object.assign({}, DEFAULT_DATALABELS_STYLE, series.dataLabels?.style),
                html: get(series, 'dataLabels.html', false),
                padding: get(series, 'dataLabels.padding', DEFAULT_DATALABELS_PADDING),
                format: series.dataLabels?.format,
            },
            custom: series.custom,
        };
    });
}
