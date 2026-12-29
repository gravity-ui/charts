import {getPreparedXAxis} from '~core/axes/x-axis';
import {getPreparedYAxis} from '~core/axes/y-axis';
import {getHorizontalAxisOffsets} from '~core/layout/chart-dimensions';
import {prepareAxisLayoutData} from '~core/series/axis-data';
import type {AxisViewport} from '~core/series/axis-data';
import type {SeriesRegistry} from '~core/series/seriesRegistry';
import type {PreparedLegend, PreparedSeries, PreparedSeriesOptions} from '~core/series/types';
import {getWidthOccupiedByYAxis} from '~core/utils';

import type {ChartXAxis, ChartYAxis, LegendConfig} from '../../types';
import type {PreparedChart} from '../types';

interface UseAxesProps {
    registry: SeriesRegistry;
    isRangeSlider?: boolean;
    seriesToMeasure?: PreparedSeries[];
    viewport?: AxisViewport;
    height: number;
    preparedChart: PreparedChart;
    legendConfig: LegendConfig | undefined;
    preparedLegend: PreparedLegend | null;
    preparedSeries: PreparedSeries[];
    preparedSeriesOptions: PreparedSeriesOptions;
    width: number;
    boundsHeight?: number;
    xAxis?: ChartXAxis;
    yAxis?: ChartYAxis[];
}

export async function getAxes(props: UseAxesProps) {
    const {
        registry,
        boundsHeight,
        viewport,
        height,
        preparedChart,
        legendConfig,
        preparedLegend,
        preparedSeries,
        width,
        xAxis,
        yAxis,
    } = props;
    const axisData = prepareAxisLayoutData({
        registry,
        series: preparedSeries,
        xAxis,
        yAxis,
        viewport,
        isRangeSlider: props.isRangeSlider,
        seriesToMeasure: props.seriesToMeasure,
    });
    if (!axisData.x.groups.some((group) => group.axis)) {
        return {xAxis: null, yAxis: [], axisData};
    }

    const estimatedPreparedYAxis = await getPreparedYAxis({
        height,
        boundsHeight: height,
        width,
        seriesData: axisData.y,
        yAxis,
        chartNumberFormat: preparedChart.formats.number,
    });
    const axesWidth = getWidthOccupiedByYAxis({preparedAxis: estimatedPreparedYAxis});
    const estimatedBoundsWidth =
        width - (axesWidth + preparedChart.margin.left + preparedChart.margin.right);
    const axisOffsets = getHorizontalAxisOffsets({
        preparedYAxis: estimatedPreparedYAxis,
        preparedLegend,
        legendConfig,
    });
    const preparedXAxis = await getPreparedXAxis({
        xAxis,
        width,
        boundsWidth: estimatedBoundsWidth,
        seriesData: axisData.x,
        scaleSeries: viewport ? axisData.scaleX : axisData.x,
        labelBounds: {leftOverflow: axisOffsets.left, rightOverflow: axisOffsets.right},
        chartNumberFormat: preparedChart.formats.number,
    });

    let estimatedBoundsHeight = boundsHeight ?? height;

    if (preparedXAxis && typeof boundsHeight !== 'number') {
        estimatedBoundsHeight =
            height -
            (preparedXAxis.title.height +
                preparedXAxis.title.margin +
                preparedXAxis.labels.margin +
                preparedXAxis.labels.height +
                (preparedXAxis.rangeSlider.enabled
                    ? preparedXAxis.rangeSlider.height + preparedXAxis.rangeSlider.margin
                    : 0) +
                (legendConfig?.height ?? 0) +
                (preparedLegend?.margin ?? 0) +
                preparedChart.margin.top +
                preparedChart.margin.bottom);
    }

    const preparedYAxis = await getPreparedYAxis({
        height,
        boundsHeight: estimatedBoundsHeight,
        width,
        seriesData: axisData.y,
        yAxis,
        chartNumberFormat: preparedChart.formats.number,
    });

    return {xAxis: preparedXAxis, yAxis: preparedYAxis, axisData};
}
