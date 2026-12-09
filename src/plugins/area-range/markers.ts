import type {PreparedYAxis} from '~core/axes/types';
import type {ChartScale} from '~core/scales/types';
import {buildHoverMarkerGetter, getMarkerFill} from '~core/shapes/marker';
import type {HoveredShapeData, MarkerItem} from '~core/shapes/types';

import type {PreparedAreaRangeSeries} from './prepared-series';
import type {AreaRangeSeriesData} from './public-types';
import type {AreaRangePointData} from './types';

interface BoundaryPoint {
    x: number;
    y: number;
    data: AreaRangeSeriesData;
    color?: string;
    fill?: string;
}

export function prepareAreaRangeMarkers(args: {
    points: AreaRangePointData[];
    series: PreparedAreaRangeSeries;
    yAxis: PreparedYAxis;
    yScale: ChartScale;
    yAxisTop: number;
    isOutsideBounds: (x: number, y: number) => boolean;
    getGradientColor?: (x: number, y: number) => string;
    preparePointFills?: (points: BoundaryPoint[], boundary: 'y0' | 'y1') => void;
}) {
    const {points, series, yAxis, yScale, yAxisTop, isOutsideBounds} = args;
    const {normal} = series.marker.states;
    const minY = yAxisTop + Math.min(...yScale.range());
    const maxY = yAxisTop + Math.max(...yScale.range());
    const markers: MarkerItem[] = [];
    const getters: Array<(data: HoveredShapeData[]) => MarkerItem[]> = [];
    const normalMarkersEnabled =
        normal.enabled || series.data.some((point) => point.marker?.states?.normal?.enabled);
    const getGradientColor = normal.color ? undefined : args.getGradientColor;

    for (const boundary of ['y0', 'y1'] as const) {
        const boundaryPoints = points.flatMap((point) => {
            const y = point[boundary];
            const value = point.data[boundary];
            if (
                point.hiddenInTooltip ||
                y === null ||
                value === null ||
                (boundary === 'y1' && point.y0 === point.y1) ||
                !Number.isFinite(point.x) ||
                !Number.isFinite(y) ||
                isOutsideBounds(point.x, y) ||
                y < minY - 0.5 ||
                y > maxY + 0.5 ||
                (typeof yAxis.min === 'number' && value < yAxis.min) ||
                (typeof yAxis.max === 'number' && value > yAxis.max)
            ) {
                return [];
            }
            const color = point.data.marker?.color ?? point.color;
            return [
                {
                    x: point.x,
                    y,
                    data: point.data,
                    color,
                    fill: color === undefined ? getGradientColor?.(point.x, y) : undefined,
                },
            ];
        });
        if (!normal.color) {
            args.preparePointFills?.(boundaryPoints, boundary);
        }
        if (normalMarkersEnabled) {
            for (const point of boundaryPoints) {
                if (!normal.enabled && !point.data.marker?.states?.normal?.enabled) continue;
                const fill = getMarkerFill(point, series);
                markers.push({
                    cx: point.x,
                    cy: point.y,
                    radius: normal.radius,
                    symbolType: normal.symbol,
                    fill,
                    stroke: normal.borderColor,
                    strokeWidth: normal.borderWidth,
                    opacity: 1,
                    active: true,
                    clipped: false,
                    series: {id: series.id},
                    data: point.data,
                });
            }
        }
        getters.push(buildHoverMarkerGetter(boundaryPoints, series));
    }

    return {
        markers,
        getHoverMarkers: (hovered: HoveredShapeData[]) => {
            const selected = hovered.map(({data, series: hoveredSeries}) => ({
                data,
                series: hoveredSeries,
            }));
            return getters.flatMap((getMarkers) => getMarkers(selected));
        },
    };
}
