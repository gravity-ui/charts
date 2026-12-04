import type {
    AxisPaddingPoint,
    MeasureBoundsArgs,
    PrepareAxisPaddingArgs,
} from '~core/scales/axis-padding';
import type {ChartScale} from '~core/scales/types';
import type {PreparedSeriesMarker} from '~core/series/types';
import {getSymbolBounds} from '~core/utils/symbol';

interface MarkerPaddingPoint {
    x: number | null;
    y: number | null;
    hiddenInLine?: boolean;
    data: {marker?: {states?: {normal?: {enabled: boolean}}}};
}

interface ProjectedMarkerSeries {
    series: {marker: PreparedSeriesMarker; yAxis: number};
    points: MarkerPaddingPoint[];
}

/** Markers contribute only on axes with automatic padding. */
export function measureAutoBounds<TSeries extends {yAxis: number}, TOptions>(
    args: MeasureBoundsArgs<TSeries, TOptions>,
    measure: (args: PrepareAxisPaddingArgs<TSeries, TOptions>) => AxisPaddingPoint[],
): AxisPaddingPoint[] {
    const {x, y} = args.expandableAxes;
    const getAutoSides = (axis: typeof x, scale?: ChartScale) => {
        const min = axis?.min?.autoPadding ?? false;
        const max = axis?.max?.autoPadding ?? false;
        const range = scale?.range();
        return range && range[0] > range[1] ? {start: max, end: min} : {start: min, end: max};
    };
    const horizontal = getAutoSides(x, args.xScale);
    const vertical = y.map((axis, index) => getAutoSides(axis, args.yScale[index]));
    const series = args.series.filter((s) => {
        const sides = vertical[s.yAxis];
        return horizontal.start || horizontal.end || sides?.start || sides?.end;
    });
    if (!series.length) return [];

    return measure({...args, series}).map((point) => ({
        ...point,
        left: horizontal.start ? point.left : 0,
        right: horizontal.end ? point.right : 0,
        top: vertical[point.yAxis]?.start ? point.top : 0,
        bottom: vertical[point.yAxis]?.end ? point.bottom : 0,
    }));
}

/** Cache normal/hover symbol geometry once per series, outside point projection. */
function createMarkerPaddingGetter(marker: PreparedSeriesMarker) {
    const {normal, hover} = marker.states;
    const bounds = (state: typeof normal | typeof hover) =>
        getSymbolBounds({
            symbolType: normal.symbol,
            // The renderer adds borderWidth to radius before stroking the path.
            radius: state.radius + state.borderWidth,
            strokeWidth: state.borderWidth,
        });
    const normalBounds = bounds(normal);
    const hoverBounds = bounds(hover);
    if (hover.halo.enabled && hover.halo.opacity > 0) {
        const haloBounds = getSymbolBounds({
            symbolType: normal.symbol,
            radius: hover.radius + hover.halo.size,
            strokeWidth: 0,
        });
        for (const side of ['left', 'right', 'top', 'bottom'] as const) {
            hoverBounds[side] = Math.max(hoverBounds[side], haloBounds[side]);
        }
    }
    return (pointNormal?: boolean) => {
        const hasNormal = normal.enabled || pointNormal;
        const hasHover = hover.enabled && (!hasNormal || hover.enabledForNormal !== false);
        if (!hasNormal && !hasHover) return undefined;
        return {
            left: Math.max(hasNormal ? normalBounds.left : 0, hasHover ? hoverBounds.left : 0),
            right: Math.max(hasNormal ? normalBounds.right : 0, hasHover ? hoverBounds.right : 0),
            top: Math.max(hasNormal ? normalBounds.top : 0, hasHover ? hoverBounds.top : 0),
            bottom: Math.max(
                hasNormal ? normalBounds.bottom : 0,
                hasHover ? hoverBounds.bottom : 0,
            ),
        };
    };
}

export function createPaddingPointFilter(xScale: ChartScale, yScale: ChartScale) {
    const xMin = Math.min(...xScale.range());
    const xMax = Math.max(...xScale.range());
    const yMin = Math.min(...yScale.range());
    const yMax = Math.max(...yScale.range());
    return (x: number | null, y: number | null): boolean =>
        x !== null &&
        y !== null &&
        Number.isFinite(x) &&
        Number.isFinite(y) &&
        x >= xMin - 0.5 &&
        x <= xMax + 0.5 &&
        y >= yMin - 0.5 &&
        y <= yMax + 0.5;
}

function appendMarkerPadding(args: {
    points: MarkerPaddingPoint[];
    marker: PreparedSeriesMarker;
    xScale: ChartScale;
    yScale: ChartScale;
    top: number;
    yAxis: number;
    result: AxisPaddingPoint[];
}) {
    const getBounds = createMarkerPaddingGetter(args.marker);
    const inRange = createPaddingPointFilter(args.xScale, args.yScale);
    for (const p of args.points) {
        const y = p.y === null ? null : p.y - args.top;
        if (p.x === null || y === null || p.hiddenInLine || !inRange(p.x, y)) continue;
        const bounds = getBounds(p.data.marker?.states?.normal?.enabled);
        if (bounds) args.result.push({x: p.x, y, yAxis: args.yAxis, ...bounds});
    }
}

/** Collect shared marker geometry after each plugin has projected its own points. */
export function collectMarkerPadding(
    args: PrepareAxisPaddingArgs,
    projected: ProjectedMarkerSeries[],
): AxisPaddingPoint[] {
    const points: AxisPaddingPoint[] = [];
    for (const item of projected) {
        const yScale = args.yScale[item.series.yAxis];
        if (!yScale) continue;
        appendMarkerPadding({
            points: item.points,
            marker: item.series.marker,
            xScale: args.xScale,
            yScale,
            top: args.split.plots[args.yAxis[item.series.yAxis].plotIndex]?.top ?? 0,
            yAxis: item.series.yAxis,
            result: points,
        });
    }
    return points;
}
