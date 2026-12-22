import type {HierarchyRectangularNode} from 'd3-hierarchy';

import type {HtmlLabel, SeriesShapeData} from '~core/shapes/types';

import type {BaseTextStyle, ChartSeriesOptions} from '../../types';

import type {PreparedTreemapSeries} from './prepared-series';
import type {TooltipDataChunkTreemap, TreemapSeriesData} from './public-types';

export interface TreemapLabelData {
    text: string;
    x: number;
    y: number;
    textAnchor: 'start';
    style: BaseTextStyle;
    nodeData: TreemapSeriesData;
}

export interface TreemapHtmlLabel extends HtmlLabel {
    nodeData: TreemapSeriesData;
    elementRef: NonNullable<HtmlLabel['elementRef']>;
}

export interface PreparedTreemapData extends SeriesShapeData {
    htmlLabels: TreemapHtmlLabel[];
    labelData: TreemapLabelData[];
    leaves: HierarchyRectangularNode<TreemapSeriesData>[];
    /** Resolved fill of each leaf: point color, then level color, then series color. */
    colors: Map<HierarchyRectangularNode<TreemapSeriesData>, string>;
    series: PreparedTreemapSeries;
}

export interface TreemapTooltipChunk extends Omit<TooltipDataChunkTreemap, 'series'> {
    series: PreparedTreemapSeries;
}

export type TreemapPluginOptions = Pick<ChartSeriesOptions, 'treemap'>;
