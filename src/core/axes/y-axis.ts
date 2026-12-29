import get from 'es-toolkit/compat/get';

import type {SeriesRegistry} from '~core/series/seriesRegistry';

import {getTickValues} from '../../components/AxisY/utils';
import type {
    BaseTextStyle,
    ChartAxisTitleRotation,
    ChartNumberFormat,
    ChartYAxis,
} from '../../types';
import {
    DASH_STYLE,
    DEFAULT_AXIS_LABEL_FONT_SIZE,
    DEFAULT_AXIS_TYPE,
    DEFAULT_Y_AXIS_MAX_PADDING,
    PLOT_LINE_HOVER_THRESHOLD,
    axisCrosshairDefaults,
    axisLabelsDefaults,
    axisTickMarksDefaults,
    yAxisTitleDefaults,
} from '../constants';
import type {ChartScale} from '../scales/types';
import {createYScale} from '../scales/y-scale';
import type {AxisDomainValue} from '../series/axis-contract';
import {getAxisPaddingDefaults, getSeriesAxisRequirements} from '../series/axis-policies';
import type {PreparedSeries} from '../series/types';
import {
    calculateNumericProperty,
    formatAxisTickLabel,
    getDefaultDateFormat,
    getHorizontalHtmlTextHeight,
    getLabelsSize,
    getMinSpaceBetween,
    getTextSizeFn,
    isAxisRelatedSeries,
    resolveNumberFormatLang,
    shouldSyncAxisWithPrimary,
    wrapText,
} from '../utils';

import type {PreparedYAxis} from './types';
import {prepareAxisPlotLabel} from './utils';

export const getYAxisLabelMaxWidth = async (args: {
    axis: PreparedYAxis;
    registry?: SeriesRegistry;
    seriesData: PreparedSeries[];
    scale?: ChartScale;
    domainValues?: AxisDomainValue[];
}) => {
    const {axis, scale, seriesData} = args;

    if (!axis.labels.enabled || !scale) {
        return {height: 0, width: 0};
    }

    const getTextSize = getTextSizeFn({style: axis.labels.style});
    const labelLineHeight = (await getTextSize('Tmp')).height;
    const tickValues = getTickValues({
        registry: args.registry,
        axis,
        scale,
        labelLineHeight,
        series: seriesData,
        domainValues: args.domainValues,
    });
    const tickStep = getMinSpaceBetween(tickValues as {value: unknown}[], (d) => Number(d.value));

    if (axis.type === 'datetime' && !axis.labels.dateFormat) {
        axis.labels.dateFormat = getDefaultDateFormat(tickStep);
    }

    const labels = tickValues.map((tick) =>
        formatAxisTickLabel({
            axis,
            value: tick.value,
            step: tickStep,
        }),
    );

    const size = await getLabelsSize({
        labels,
        style: axis.labels.style,
        rotation: axis.labels.rotation,
        html: axis.labels.html,
    });

    return {height: size.maxHeight, width: size.maxWidth};
};

const VALID_Y_AXIS_TITLE_ROTATION = [0, -90, 90];

function getAxisTitleRotation(
    value: number | undefined,
    axisPosition: ChartYAxis['position'],
): ChartAxisTitleRotation {
    if (typeof value !== 'undefined' && VALID_Y_AXIS_TITLE_ROTATION.includes(value)) {
        return value as ChartAxisTitleRotation;
    }
    return axisPosition === 'left' ? -90 : 90;
}

export const getPreparedYAxis = ({
    domainValues,
    height,
    boundsHeight,
    width,
    seriesData,
    yAxis,
    chartNumberFormat,
    registry,
}: {
    domainValues?: AxisDomainValue[][];
    height: number;
    boundsHeight: number;
    width: number;
    registry?: SeriesRegistry;
    seriesData: PreparedSeries[];
    yAxis: ChartYAxis[] | undefined;
    chartNumberFormat?: ChartNumberFormat;
}): Promise<PreparedYAxis[]> => {
    const axisByPlot: ChartYAxis[][] = [];
    const axisItems = yAxis || [{} as ChartYAxis];

    const hasAxisRelatedSeries = seriesData.some((s) => isAxisRelatedSeries(s, registry));
    if (!hasAxisRelatedSeries) {
        return Promise.resolve([]);
    }

    return Promise.all(
        axisItems.map(async (axisItem, axisIndex) => {
            const plotIndex = get(axisItem, 'plotIndex', 0);
            const firstPlotAxis = !axisByPlot[plotIndex];
            if (firstPlotAxis) {
                axisByPlot[plotIndex] = [];
            }
            axisByPlot[plotIndex].push(axisItem);
            const defaultAxisPosition = firstPlotAxis ? 'left' : 'right';
            const axisPosition = get(axisItem, 'position', defaultAxisPosition);

            const axisSeriesData = seriesData.filter((s) => get(s, 'yAxis', 0) === axisIndex);
            const requirements = getSeriesAxisRequirements(
                axisSeriesData,
                'y',
                undefined,
                registry,
            );
            const defaultPadding = getAxisPaddingDefaults(requirements, boundsHeight);

            const isAxisVisible = axisItem.visible ?? true;
            const labelsEnabled = isAxisVisible && get(axisItem, 'labels.enabled', true);

            const labelsStyle: BaseTextStyle = {
                fontSize: get(axisItem, 'labels.style.fontSize', DEFAULT_AXIS_LABEL_FONT_SIZE),
            };
            const labelsHtml = get(axisItem, 'labels.html', false);
            const labelsLineHeight = labelsHtml
                ? getHorizontalHtmlTextHeight({text: 'Tmp', style: labelsStyle})
                : (await getTextSizeFn({style: labelsStyle})('Tmp')).height;
            const titleText = isAxisVisible ? get(axisItem, 'title.text', '') : '';
            const titleStyle = {
                ...yAxisTitleDefaults.style,
                ...get(axisItem, 'title.style'),
            };
            const titleMaxRowsCount = get(
                axisItem,
                'title.maxRowCount',
                yAxisTitleDefaults.maxRowCount,
            );
            const estimatedTitleRows = (
                await wrapText({
                    text: titleText,
                    style: titleStyle,
                    width: height,
                })
            ).slice(0, titleMaxRowsCount);
            const titleRotation = getAxisTitleRotation(axisItem.title?.rotation, axisPosition);
            const titleMaxWidth =
                titleRotation === 0
                    ? calculateNumericProperty({
                          value: axisItem.title?.maxWidth ?? '20%',
                          base: width,
                      })
                    : calculateNumericProperty({
                          value: axisItem.title?.maxWidth ?? '100%',
                          base: height,
                      });
            const titleSize = await getLabelsSize({
                labels: [titleText],
                style: titleStyle,
                html: axisItem.title?.html,
            });

            const axisType = get(axisItem, 'type', DEFAULT_AXIS_TYPE);
            const shouldHideGrid = !isAxisVisible || requirements.hideGrid;
            const zeroDefaultPadding = axisItem.type === 'datetime' && Boolean(axisItem.timestamps);

            let gridEnabled: boolean;

            if (shouldHideGrid) {
                gridEnabled = false;
            } else {
                const gridEnabledProp = get(axisItem, 'grid.enabled');
                if (firstPlotAxis) {
                    gridEnabled = gridEnabledProp ?? true;
                } else {
                    gridEnabled = shouldSyncAxisWithPrimary(axisItem, axisByPlot[plotIndex][0])
                        ? false
                        : !(axisByPlot[plotIndex][0].visible ?? true);
                }
            }
            const preparedAxis: PreparedYAxis = {
                hasFixedDomain: Boolean(requirements.fixedDomain),
                domainValues: domainValues?.[axisIndex],
                type: axisType,
                labels: {
                    enabled: labelsEnabled,
                    margin: labelsEnabled
                        ? get(axisItem, 'labels.margin', axisLabelsDefaults.margin)
                        : 0,
                    padding: labelsEnabled ? get(axisItem, 'labels.padding', 4) : 0,
                    dateFormat: get(axisItem, 'labels.dateFormat'),
                    numberFormat: resolveNumberFormatLang(
                        axisItem.labels?.numberFormat,
                        chartNumberFormat,
                    ),
                    style: labelsStyle,
                    rotation: labelsHtml ? 0 : get(axisItem, 'labels.rotation', 0),
                    width: 0,
                    height: 0,
                    lineHeight: labelsLineHeight,
                    maxWidth:
                        calculateNumericProperty({base: width, value: axisItem.labels?.maxWidth}) ??
                        axisLabelsDefaults.maxWidth,
                    html: labelsHtml,
                },
                lineColor: get(axisItem, 'lineColor'),
                lineVisible: get(axisItem, 'lineVisible', true),
                categories: axisItem.categories,
                timestamps: get(axisItem, 'timestamps'),
                title: {
                    text: titleText,
                    margin: get(axisItem, 'title.margin', yAxisTitleDefaults.margin),
                    style: titleStyle,
                    width: Math.min(titleSize.maxWidth, titleMaxWidth ?? Infinity),
                    height: titleSize.maxHeight * estimatedTitleRows.length,
                    align: get(axisItem, 'title.align', yAxisTitleDefaults.align),
                    maxRowCount: titleMaxRowsCount,
                    html: axisItem.title?.html ?? false,
                    maxWidth: titleMaxWidth ?? Infinity,
                    rotation: titleRotation,
                },
                min: get(axisItem, 'min'),
                max: get(axisItem, 'max'),
                padding: {
                    min: axisItem.padding?.min ?? defaultPadding.min,
                    max:
                        axisItem.padding?.max ??
                        (zeroDefaultPadding
                            ? 0
                            : (defaultPadding.max ?? DEFAULT_Y_AXIS_MAX_PADDING)),
                },
                startOnTick: get(axisItem, 'startOnTick'),
                endOnTick: get(axisItem, 'endOnTick'),
                grid: {
                    enabled: gridEnabled,
                    dashStyle: get(axisItem, 'grid.dashStyle', DASH_STYLE.Solid),
                },
                ticks: {
                    pixelInterval: axisItem.ticks?.interval
                        ? calculateNumericProperty({
                              base: height,
                              value: axisItem.ticks?.interval,
                          })
                        : undefined,
                    values: axisItem.ticks?.values,
                },
                tickMarks: {
                    enabled:
                        isAxisVisible &&
                        get(axisItem, 'tickMarks.enabled', axisTickMarksDefaults.enabled),
                    length: get(axisItem, 'tickMarks.length', axisTickMarksDefaults.length),
                },
                position: axisPosition,
                plotIndex: get(axisItem, 'plotIndex', 0),
                plotLines: get(axisItem, 'plotLines', []).map((d) => ({
                    value: get(d, 'value', 0),
                    color: get(d, 'color', 'var(--g-color-base-brand)'),
                    width: get(d, 'width', 1),
                    dashStyle: get(d, 'dashStyle', DASH_STYLE.Solid),
                    hoverThreshold: get(d, 'hoverThreshold', PLOT_LINE_HOVER_THRESHOLD),
                    opacity: get(d, 'opacity', 1),
                    layerPlacement: get(d, 'layerPlacement', 'before'),
                    custom: d.custom,
                    label: prepareAxisPlotLabel(d),
                })),
                plotBands: get(axisItem, 'plotBands', []).map((d) => ({
                    color: get(d, 'color', 'var(--g-color-base-brand)'),
                    opacity: get(d, 'opacity', 1),
                    from: get(d, 'from', 0),
                    to: get(d, 'to', 0),
                    align: get(d, 'align', 'start'),
                    size: d.size,
                    layerPlacement: get(d, 'layerPlacement', 'before'),
                    custom: d.custom,
                    label: prepareAxisPlotLabel(d),
                })),
                // x, y and hitbox are populated later in prepare-axis-data
                // after pixel coordinates and element dimensions are computed
                plotShapes: get(axisItem, 'plotShapes', []).map((d) => ({
                    custom: d.custom,
                    hitbox: {x: 0, y: 0, width: 0, height: 0},
                    layerPlacement: get(d, 'layerPlacement', 'before'),
                    opacity: get(d, 'opacity', 1),
                    renderer: d.renderer,
                    value: d.value,
                    x: 0,
                    y: 0,
                })),
                crosshair: {
                    enabled: get(axisItem, 'crosshair.enabled', axisCrosshairDefaults.enabled),
                    color: get(axisItem, 'crosshair.color', axisCrosshairDefaults.color),
                    layerPlacement: get(
                        axisItem,
                        'crosshair.layerPlacement',
                        axisCrosshairDefaults.layerPlacement,
                    ),
                    snap: get(axisItem, 'crosshair.snap', axisCrosshairDefaults.snap),
                    dashStyle: get(
                        axisItem,
                        'crosshair.dashStyle',
                        axisCrosshairDefaults.dashStyle,
                    ),
                    width: get(axisItem, 'crosshair.width', axisCrosshairDefaults.width),
                    opacity: get(axisItem, 'crosshair.opacity', axisCrosshairDefaults.opacity),
                },
                visible: get(axisItem, 'visible', true),
                order: axisItem.order,
            };

            if (labelsEnabled) {
                const scale = createYScale({
                    registry,
                    domainValues: domainValues?.[axisIndex],
                    axis: preparedAxis,
                    boundsHeight,
                    series: axisSeriesData,
                });
                const {height: labelsHeight, width: labelsWidth} = await getYAxisLabelMaxWidth({
                    registry,
                    domainValues: domainValues?.[axisIndex],
                    axis: preparedAxis,
                    seriesData: axisSeriesData,
                    scale,
                });

                preparedAxis.labels.height = labelsHeight;
                preparedAxis.labels.width = Math.min(preparedAxis.labels.maxWidth, labelsWidth);
            }

            return preparedAxis;
        }),
    );
};
