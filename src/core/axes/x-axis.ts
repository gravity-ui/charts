import get from 'es-toolkit/compat/get';

import type {SeriesRegistry} from '~core/series/seriesRegistry';

import type {BaseTextStyle, ChartAxisLabels, ChartNumberFormat, ChartXAxis} from '../../types';
import {
    DASH_STYLE,
    DEFAULT_AXIS_LABEL_FONT_SIZE,
    DEFAULT_X_AXIS_MAX_PADDING,
    PLOT_LINE_HOVER_THRESHOLD,
    axisCrosshairDefaults,
    axisLabelsDefaults,
    axisTickMarksDefaults,
    xAxisTitleDefaults,
} from '../constants';
import {createXScale} from '../scales/x-scale';
import {getAxisPaddingDefaults, getSeriesAxisRequirements} from '../series/axis-policies';
import type {PreparedSeries} from '../series/types';
import {
    TIME_UNITS,
    calculateCos,
    calculateNumericProperty,
    calculateSin,
    formatAxisTickLabel,
    getDefaultDateFormat,
    getHorizontalHtmlTextHeight,
    getLabelsSize,
    getMinSpaceBetween,
    getTextSizeFn,
    isAxisRelatedSeries,
    resolveNumberFormatLang,
    wrapText,
} from '../utils';
import {getSvgLabelCandidate, getVisibleLabelIndexes} from '../utils/axis/label-collision';
import {getXAxisTickValues} from '../utils/axis/x-axis';
import {getXAxisLabelGeometry} from '../utils/axis/x-axis-label';

import {getPreparedRangeSlider} from './range-slider';
import type {PreparedXAxis} from './types';
import {prepareAxisPlotLabel} from './utils';

interface XAxisLabelBounds {
    leftOverflow: number;
    rightOverflow: number;
}

export async function setXAxisLabelSettings({
    registry,
    axis,
    scale,
    seriesData,
    width,
    axisLabels,
    labelBounds = {leftOverflow: 0, rightOverflow: 0},
}: {
    axis: PreparedXAxis;
    scale: ReturnType<typeof createXScale>;
    registry?: SeriesRegistry;
    seriesData: PreparedSeries[];
    width: number;
    axisLabels?: ChartAxisLabels;
    labelBounds?: XAxisLabelBounds;
}) {
    if (!scale) {
        axis.labels.height = 0;
        axis.labels.rotation = 0;
        return;
    }

    const measureText = getTextSizeFn({style: axis.labels.style});
    const textSizes = new Map<string, ReturnType<typeof measureText>>();
    const getTextSize = (text: string) => {
        let size = textSizes.get(text);
        if (!size) {
            size = measureText(text);
            textSizes.set(text, size);
        }
        return size;
    };
    const labelLineHeight = (await getTextSize('Tmp')).height;
    const tickValues = getXAxisTickValues({
        registry,
        axis,
        scale,
        labelLineHeight,
        series: seriesData,
    });
    const tickStep = getMinSpaceBetween(tickValues as {value: unknown}[], (d) => Number(d.value));
    if (axis.type === 'datetime') {
        axis.labels.dateFormat =
            axisLabels?.dateFormat ??
            (tickStep >= TIME_UNITS.day
                ? getDefaultDateFormat(tickStep, axisLabels?.dateTimeLabelFormats)
                : undefined);
    }
    const labels = tickValues.map((tick) =>
        formatAxisTickLabel({
            axis,
            value: tick.value,
            step: tickStep,
        }),
    );
    const labelMaxWidth =
        tickValues.length > 1
            ? getMinSpaceBetween<{x: number}>(tickValues, (d) => d.x) - axis.labels.padding * 2
            : width;
    const hasOverlappingLabels = async () => {
        for (let i = 0; i < labels.length; i++) {
            const size = await getTextSize(labels[i]);
            if (size.width > labelMaxWidth) {
                return true;
            }
        }

        return false;
    };

    const labelHeights = new Map<number, Promise<number>>();
    const getLabelHeight = (rotation: number) => {
        let height = labelHeights.get(rotation);
        if (!height) {
            height = (async () => {
                const labelsHeight =
                    rotation || axis.labels.html
                        ? (
                              await getLabelsSize({
                                  labels,
                                  style: axis.labels.style,
                                  rotation,
                                  html: axis.labels.html,
                              })
                          ).maxHeight
                        : axis.labels.lineHeight;
                const maxHeight = rotation
                    ? Math.abs(calculateSin(rotation)) * axis.labels.maxWidth +
                      Math.abs(calculateCos(rotation)) * axis.labels.lineHeight
                    : labelsHeight;

                return Math.min(maxHeight, labelsHeight);
            })();
            labelHeights.set(rotation, height);
        }
        return height;
    };

    const autoRotation = axisLabels?.autoRotation ?? axis.type !== 'datetime';
    const overlapping =
        axis.labels.html || axis.ticks.values !== undefined ? false : await hasOverlappingLabels();
    let defaultRotation = overlapping && autoRotation ? -45 : 0;
    if (
        autoRotation &&
        !axis.labels.html &&
        axisLabels?.rotation === undefined &&
        axis.ticks.values !== undefined
    ) {
        const visibleCount = async (angle: 0 | -45) => {
            const labelHeight = await getLabelHeight(angle);
            const renderedLabels = await Promise.all(
                tickValues.map((tick, index) =>
                    getXAxisLabelGeometry({
                        getTextSize,
                        text: labels[index],
                        rotation: angle,
                        labelHeight,
                        labelMargin: axis.labels.margin,
                        left: tick.x,
                        labelMaxWidth: Math.min(width, axis.labels.maxWidth),
                        axisWidth: width,
                        ...labelBounds,
                    }),
                ),
            );
            const candidates = renderedLabels.flatMap((label, index) => {
                const candidate = getSvgLabelCandidate(label, index, tickValues[index].x);
                return candidate ? [candidate] : [];
            });
            return getVisibleLabelIndexes(candidates, axis.labels.padding * 2).size;
        };
        const [rotatedCount, horizontalCount] = await Promise.all([
            visibleCount(-45),
            visibleCount(0),
        ]);
        defaultRotation = rotatedCount > horizontalCount ? -45 : 0;
    }
    const rotation = axis.labels.html ? 0 : (axisLabels?.rotation ?? defaultRotation);

    axis.labels.height = await getLabelHeight(rotation);
    axis.labels.rotation = rotation;
}

export const getPreparedXAxis = async ({
    xAxis,
    seriesData,
    width,
    boundsWidth,
    labelBounds,
    chartNumberFormat,
    registry,
}: {
    xAxis?: ChartXAxis;
    registry?: SeriesRegistry;
    seriesData: PreparedSeries[];
    width: number;
    boundsWidth: number;
    labelBounds?: XAxisLabelBounds;
    chartNumberFormat?: ChartNumberFormat;
}): Promise<PreparedXAxis | null> => {
    const hasAxisRelatedSeries = seriesData.some((s) => isAxisRelatedSeries(s, registry));
    if (!hasAxisRelatedSeries) {
        return Promise.resolve(null);
    }
    const requirements = getSeriesAxisRequirements(seriesData, 'x', undefined, registry);
    const defaultPadding = getAxisPaddingDefaults(requirements, boundsWidth);

    const isAxisVisible = xAxis?.visible ?? true;

    const titleText = isAxisVisible ? get(xAxis, 'title.text', '') : '';
    const titleStyle: BaseTextStyle = {
        ...xAxisTitleDefaults.style,
        ...get(xAxis, 'title.style'),
    };
    const titleMaxRowsCount = get(xAxis, 'title.maxRowCount', xAxisTitleDefaults.maxRowCount);
    const estimatedTitleRows = (
        await wrapText({
            text: titleText,
            style: titleStyle,
            width,
        })
    ).slice(0, titleMaxRowsCount);
    const titleSize = await getLabelsSize({
        labels: [titleText],
        style: titleStyle,
    });

    const isLabelsEnabled = isAxisVisible && (xAxis?.labels?.enabled ?? true);
    const labelsStyle = {
        fontSize: get(xAxis, 'labels.style.fontSize', DEFAULT_AXIS_LABEL_FONT_SIZE),
    };
    const labelsHtml = xAxis?.labels?.html ?? false;
    let labelsLineHeight = 0;
    if (isLabelsEnabled) {
        labelsLineHeight = labelsHtml
            ? getHorizontalHtmlTextHeight({text: 'Tmp', style: labelsStyle})
            : (await getTextSizeFn({style: labelsStyle})('Tmp')).height;
    }

    const shouldHideGrid = isAxisVisible === false || requirements.hideGrid;
    const preparedRangeSlider = getPreparedRangeSlider({xAxis});

    const preparedXAxis: PreparedXAxis = {
        type: get(xAxis, 'type', 'linear'),
        labels: {
            enabled: isLabelsEnabled,
            margin: isLabelsEnabled ? get(xAxis, 'labels.margin', axisLabelsDefaults.margin) : 0,
            padding: get(xAxis, 'labels.padding', axisLabelsDefaults.padding),
            dateFormat: get(xAxis, 'labels.dateFormat'),
            dateTimeLabelFormats: get(xAxis, 'labels.dateTimeLabelFormats'),
            numberFormat: resolveNumberFormatLang(xAxis?.labels?.numberFormat, chartNumberFormat),
            rotation: get(xAxis, 'labels.rotation', 0),
            style: labelsStyle,
            width: 0,
            height: 0,
            lineHeight: labelsLineHeight,
            maxWidth:
                calculateNumericProperty({base: width, value: xAxis?.labels?.maxWidth}) ??
                axisLabelsDefaults.maxWidth,
            html: labelsHtml,
        },
        lineColor: get(xAxis, 'lineColor'),
        lineVisible: get(xAxis, 'lineVisible', true),
        categories: xAxis?.categories,
        timestamps: get(xAxis, 'timestamps'),
        title: {
            text: titleText,
            style: titleStyle,
            margin: get(xAxis, 'title.margin', xAxisTitleDefaults.margin),
            height: titleSize.maxHeight * estimatedTitleRows.length,
            width: titleSize.maxWidth,
            align: get(xAxis, 'title.align', xAxisTitleDefaults.align),
            maxRowCount: get(xAxis, 'title.maxRowCount', xAxisTitleDefaults.maxRowCount),
            rotation: 0,
            maxWidth: Infinity,
            html: false,
        },
        min: get(xAxis, 'min'),
        max: get(xAxis, 'max'),
        startOnTick: get(xAxis, 'startOnTick'),
        endOnTick: get(xAxis, 'endOnTick'),
        padding: {
            min: xAxis?.padding?.min ?? defaultPadding.min,
            max: xAxis?.padding?.max ?? defaultPadding.max ?? DEFAULT_X_AXIS_MAX_PADDING,
        },
        grid: {
            enabled: shouldHideGrid ? false : get(xAxis, 'grid.enabled', true),
            dashStyle: get(xAxis, 'grid.dashStyle', DASH_STYLE.Solid),
        },
        ticks: {
            pixelInterval: xAxis?.ticks?.interval
                ? calculateNumericProperty({
                      base: width,
                      value: xAxis.ticks.interval,
                  })
                : undefined,
            values: xAxis?.ticks?.values,
        },
        tickMarks: {
            enabled:
                isAxisVisible && get(xAxis, 'tickMarks.enabled', axisTickMarksDefaults.enabled),
            length: get(xAxis, 'tickMarks.length', axisTickMarksDefaults.length),
        },
        position: 'bottom',
        plotIndex: 0,
        plotLines: get(xAxis, 'plotLines', []).map((d) => ({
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
        plotBands: get(xAxis, 'plotBands', []).map((d) => ({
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
        plotShapes: get(xAxis, 'plotShapes', []).map((d) => ({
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
            enabled: get(xAxis, 'crosshair.enabled', axisCrosshairDefaults.enabled),
            color: get(xAxis, 'crosshair.color', axisCrosshairDefaults.color),
            layerPlacement: get(
                xAxis,
                'crosshair.layerPlacement',
                axisCrosshairDefaults.layerPlacement,
            ),
            snap: get(xAxis, 'crosshair.snap', axisCrosshairDefaults.snap),
            dashStyle: get(xAxis, 'crosshair.dashStyle', axisCrosshairDefaults.dashStyle),
            width: get(xAxis, 'crosshair.width', axisCrosshairDefaults.width),
            opacity: get(xAxis, 'crosshair.opacity', axisCrosshairDefaults.opacity),
        },
        visible: isAxisVisible,
        order: xAxis?.order,
        rangeSlider: preparedRangeSlider,
    };

    if (isLabelsEnabled) {
        await setXAxisLabelSettings({
            registry,
            axis: preparedXAxis,
            scale: createXScale({registry, axis: preparedXAxis, series: seriesData, boundsWidth}),
            seriesData,
            width: boundsWidth,
            axisLabels: xAxis?.labels,
            labelBounds,
        });
    }

    return preparedXAxis;
};
