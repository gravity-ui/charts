import get from 'es-toolkit/compat/get';

import type {SeriesRegistry} from '~core/series/seriesRegistry';

import type {PreparedChart, PreparedTitle} from '../../../hooks/types';
import type {ChartData, ChartSeries} from '../../../types';

import {getPreparedZoom} from './zoom';

const getMarginTop = (args: {chart: ChartData['chart']; preparedTitle?: PreparedTitle}) => {
    const {chart, preparedTitle} = args;
    let marginTop = get(chart, 'margin.top', 0);

    if (preparedTitle?.height) {
        marginTop += preparedTitle.height + preparedTitle.margin;
    }

    return marginTop;
};

const getMarginRight = (args: {chart: ChartData['chart']}) => {
    const {chart} = args;

    return get(chart, 'margin.right', 0);
};

export const getPreparedChart = (args: {
    chart: ChartData['chart'];
    formats: ChartData['formats'];
    registry?: SeriesRegistry;
    seriesData: ChartSeries[];
    preparedTitle?: PreparedTitle;
}): PreparedChart => {
    const {chart, formats, preparedTitle, seriesData} = args;
    const marginTop = getMarginTop({chart, preparedTitle});
    const marginBottom = get(chart, 'margin.bottom', 0);
    const marginLeft = get(chart, 'margin.left', 0);
    const marginRight = getMarginRight({chart});
    const zoom = getPreparedZoom({registry: args.registry, zoom: chart?.zoom, seriesData});

    return {
        margin: {
            top: marginTop,
            right: marginRight,
            bottom: marginBottom,
            left: marginLeft,
        },
        formats: {number: {lang: formats?.number?.lang}},
        zoom,
    };
};
