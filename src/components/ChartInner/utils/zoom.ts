import intersection from 'es-toolkit/compat/intersection';

import {brushDefaults} from '~core/constants';
import type {ZoomType} from '~core/constants';
import type {SeriesRegistry} from '~core/series/seriesRegistry';
import {getSeriesPlugin} from '~core/series/seriesRegistry';
import {merge} from '~core/utils/merge';

import type {PreparedZoom} from '../../../hooks/types';
import type {ChartBrush, ChartSeries, ChartZoom} from '../../../types';

export function getZoomType(args: {
    registry?: SeriesRegistry;
    seriesData: ChartSeries[];
    zoomType?: ZoomType;
}): ZoomType | undefined {
    const {seriesData, zoomType} = args;
    const possibleZoomTypes: ZoomType[][] = seriesData.map((s) => {
        return getSeriesPlugin(s.type, args.registry).zoom?.types ?? [];
    });
    const availableZoomTypes = intersection(...possibleZoomTypes) as ZoomType[];

    if (zoomType && availableZoomTypes.includes(zoomType)) {
        return zoomType;
    }

    const possibleDefaultZoomTypes: ZoomType[] = seriesData
        .map((s) => {
            return getSeriesPlugin(s.type, args.registry).zoom?.defaultType;
        })
        .filter(Boolean) as ZoomType[];
    const availableDefaultZoomTypes = intersection(
        possibleDefaultZoomTypes,
        ...possibleZoomTypes,
    ) as ZoomType[];

    if (availableDefaultZoomTypes.length) {
        return availableDefaultZoomTypes[0];
    }

    return undefined;
}

export function getPreparedZoom(args: {
    zoom?: ChartZoom;
    registry?: SeriesRegistry;
    seriesData: ChartSeries[];
}): PreparedZoom | null {
    const {zoom, seriesData} = args;

    if (!zoom?.enabled) {
        return null;
    }

    const type = getZoomType({registry: args.registry, seriesData, zoomType: zoom.type});

    if (!type) {
        return null;
    }

    const brush = merge({}, brushDefaults, zoom?.brush, {
        borderWidth: 0,
        handles: {enabled: false},
    } satisfies Partial<ChartBrush>);

    return {
        brush,
        resetButton: {
            align: zoom?.resetButton?.align || 'top-right',
            offset: Object.assign({x: 0, y: 0}, zoom?.resetButton?.offset),
            relativeTo: zoom?.resetButton?.relativeTo || 'chart-box',
        },
        type,
    };
}
