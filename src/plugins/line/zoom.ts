import {max, min} from 'd3-array';
import isNil from 'es-toolkit/compat/isNil';

import type {AxisDomainValue, DomainAxis, GetAxisDataArgs} from '~core/series/axis-contract';
import {getDomainPoints} from '~core/series/domain-points';
import type {FilterSeriesDataArgs} from '~core/zoom/filter-data';
import {filterPoints} from '~core/zoom/filter-data';

import {getCurveFactory} from '../interpolation';
import {getVisiblePathYValues} from '../path-domain';

import type {PlacementSegment} from './auto-placement';
import {getLineSegments, segmentIntersectsRect} from './auto-placement';
import {hasSmoothInterpolation, isVisibleLinePoint} from './path';
import type {LineSeries} from './public-types';

interface PathRun {
    start: number;
    end: number;
    first: number;
    last: number;
}

interface ProjectedPoint {
    x: number | null;
    y: number | null;
}

function getStepSegments(
    points: ProjectedPoint[],
    position: Extract<LineSeries['interpolation'], {type: 'step'}>['position'],
): PlacementSegment[] {
    const segments: PlacementSegment[] = [];
    let t = 1;
    if (position === 'before') t = 0;
    if (position === 'middle') t = 0.5;
    const append = (
        x1: number,
        y1: number,
        x2: number,
        y2: number,
        pointIndices: readonly [number, number],
    ) => {
        segments.push({
            halfWidth: 0,
            x1,
            y1,
            x2,
            y2,
            xMin: Math.min(x1, x2),
            xMax: Math.max(x1, x2),
            yMin: Math.min(y1, y2),
            yMax: Math.max(y1, y2),
            pointIndices,
        });
    };
    for (let index = 1; index < points.length; index++) {
        const previous = points[index - 1];
        const point = points[index];
        if (!isVisibleLinePoint(previous) || !isVisibleLinePoint(point)) continue;
        // Intermediate step vertices belong to the same pair of original samples.
        const pointIndices = [index - 1, index] as const;
        if (previous.x === point.x && previous.y === point.y) {
            append(previous.x, previous.y, point.x, point.y, pointIndices);
            continue;
        }
        const x = previous.x * (1 - t) + point.x * t;
        if (previous.x !== x) append(previous.x, previous.y, x, previous.y, pointIndices);
        if (previous.y !== point.y) append(x, previous.y, x, point.y, pointIndices);
        if (x !== point.x) append(x, point.y, point.x, point.y, pointIndices);
    }
    return segments;
}

function createCoordinateProjector(axis: DomainAxis) {
    const categories = axis.type === 'category' ? new Map<string, number>() : undefined;
    if (categories) {
        axis.categories?.forEach((category, index) => {
            if (!categories.has(category)) categories.set(category, index);
        });
    }
    const transform = axis.type === 'logarithmic' ? Math.log : Number;
    return (value: AxisDomainValue): number | null => {
        if (isNil(value)) return null;
        const numeric =
            categories && typeof value === 'string' ? categories.get(value) : Number(value);
        if (isNil(numeric) || (categories && numeric === -1)) return null;
        const projected = transform(numeric);
        return Number.isFinite(projected) ? projected : null;
    };
}

type LinePathSeries = Pick<LineSeries, 'data' | 'interpolation'>;

export function filterLineData({series, viewport}: FilterSeriesDataArgs<LinePathSeries>) {
    const {interpolation} = series;
    const projectX = createCoordinateProjector(viewport.x);
    const projectY = createCoordinateProjector(viewport.y);
    const selection = filterPoints(series.data, viewport, {
        mode: 'path',
        isDefined: (point) => projectX(point.x) !== null && projectY(point.y) !== null,
    });
    const stepped = interpolation?.type === 'step';
    const smooth = hasSmoothInterpolation(series);
    if (
        selection.data.length ||
        viewport.x.type === 'category' ||
        viewport.x.excluded ||
        viewport.y.excluded
    )
        return selection;

    // One linear or stepped X crossing needs neither a geometry scan nor gap separators.
    if (!smooth && !viewport.y.range && selection.shapeData?.length === 2) return selection;

    // Check the original path: segments entering adjacent rectangle edges may have no retained anchors.
    const points = series.data.map((point) => ({
        x: projectX(point.x),
        y: projectY(point.y),
    }));
    const segments = stepped
        ? getStepSegments(points, interpolation.position)
        : getLineSegments([
              {
                  points,
                  curveFactory: smooth ? getCurveFactory(interpolation) : undefined,
                  lineWidth: 0,
                  trackPointIndices: true,
              },
          ]);
    const [xMin, xMax] = viewport.x.range
        ? viewport.x.range.map(projectX)
        : [min(segments, (segment) => segment.xMin), max(segments, (segment) => segment.xMax)];
    const [yMin, yMax] = viewport.y.range
        ? viewport.y.range.map(projectY)
        : [min(segments, (segment) => segment.yMin), max(segments, (segment) => segment.yMax)];
    if (isNil(xMin) || isNil(xMax) || isNil(yMin) || isNil(yMax) || xMin > xMax || yMin > yMax) {
        return {...selection, shapeData: []};
    }
    const rect = {x: xMin, y: yMin, width: xMax - xMin, height: yMax - yMin};
    const runs: PathRun[] = [];
    let run: PathRun | undefined;
    const pointRuns = points.map((point, index) => {
        if (!isVisibleLinePoint(point)) {
            run = undefined;
            return undefined;
        }
        if (!run) {
            run = {start: index, end: index, first: Infinity, last: -1};
            runs.push(run);
        }
        run.end = index;
        return run;
    });
    for (const segment of segments) {
        if (!segmentIntersectsRect(segment, rect)) continue;
        const [from, to] = segment.pointIndices as readonly [number, number];
        const pathRun = pointRuns[from] as PathRun;
        pathRun.first = Math.min(pathRun.first, from);
        pathRun.last = Math.max(pathRun.last, to);
    }
    const shapeData: LineSeries['data'] = [];
    let gapIndex: number | undefined;
    for (const pathRun of runs) {
        if (pathRun.last === -1) continue;
        if (gapIndex !== undefined) shapeData.push(series.data[gapIndex]);
        let {first, last} = pathRun;
        if (smooth) {
            // Cardinal/monotone tangents also depend on the neighboring distinct samples.
            while (first > pathRun.start) {
                first--;
                if (
                    points[first].x !== points[pathRun.first].x ||
                    points[first].y !== points[pathRun.first].y
                )
                    break;
            }
            while (last < pathRun.end) {
                last++;
                if (
                    points[last].x !== points[pathRun.last].x ||
                    points[last].y !== points[pathRun.last].y
                )
                    break;
            }
        }
        // Preserve intervening points so an offscreen detour keeps its original path.
        for (let index = first; index <= last; index++) shapeData.push(series.data[index]);
        gapIndex = pathRun.end + 1;
    }
    return {...selection, shapeData};
}

export function getLineAxisData({series, viewport}: GetAxisDataArgs<LinePathSeries>) {
    const xRange = viewport?.x.range;
    if (
        !viewport ||
        (!xRange &&
            (viewport.x.type === 'category' ||
                viewport.y.type === 'category' ||
                !series.some(canOvershootSamples)))
    ) {
        return undefined;
    }
    const values: AxisDomainValue[] = [];
    for (const item of series) {
        const pathValues =
            xRange || canOvershootSamples(item)
                ? getVisiblePathYValues({
                      points: item.data,
                      viewport,
                      curveFactory: getCurveFactory(item.interpolation),
                  })
                : undefined;
        // Without X zoom, curve extrema extend the sample domain.
        if (!xRange || !pathValues) {
            const samples =
                xRange || viewport.y.range ? getDomainPoints(item.data, viewport) : item.data;
            for (const point of samples) {
                values.push(point?.y);
            }
        }
        for (const value of pathValues ?? []) {
            values.push(value);
        }
    }
    return {domainValues: values};
}

function canOvershootSamples({interpolation}: Pick<LineSeries, 'interpolation'>) {
    return interpolation?.type === 'cardinal' && interpolation.tension !== 1;
}
