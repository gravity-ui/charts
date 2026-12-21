import {ascending, descending, sort} from 'd3-array';
import {
    stratify,
    treemap,
    treemapBinary,
    treemapDice,
    treemapSlice,
    treemapSliceDice,
    treemapSquarify,
} from 'd3-hierarchy';
import type {HierarchyRectangularNode} from 'd3-hierarchy';

import {LayoutAlgorithm} from '~core/constants';
import {getLabelsSize, getTextSizeFn, getTextWithElipsis} from '~core/utils';
import type {FontResolver} from '~core/utils/font';
import {getFormattedValue} from '~core/utils/format';

import type {HtmlItem} from '../../types';

import type {PreparedTreemapSeries} from './prepared-series';
import type {TreemapSeriesData} from './public-types';
import type {PreparedTreemapData, TreemapLabelData} from './types';

const DEFAULT_PADDING = 1;

type LabelItem = HtmlItem | TreemapLabelData;

async function getLabels(args: {
    resolveFont?: FontResolver;
    data: HierarchyRectangularNode<TreemapSeriesData>[];
    options: PreparedTreemapSeries['dataLabels'];
}) {
    const {
        data,
        options: {html, padding, align, style},
    } = args;

    const getTextSize = getTextSizeFn({
        resolveFont: args.resolveFont,
        style,
    });
    const acc: LabelItem[] = [];

    for (let index = 0; index < data.length; index++) {
        const d = data[index];

        const texts = Array.isArray(d.data.name) ? d.data.name : [d.data.name];
        const left = d.x0 + padding;
        const right = d.x1 - padding;
        const spaceWidth = Math.max(0, right - left);
        let availableSpaceHeight = Math.max(0, d.y1 - d.y0 - padding);

        let prevLabelsHeight = 0;

        for (let i = 0; i < texts.length; i++) {
            const text = texts[i];

            const label = getFormattedValue({value: text, ...args.options});
            let labelMaxHeight = 0;
            let labelMaxWidth = 0;
            let hangingOffset = 0;
            if (html) {
                const size =
                    (await getLabelsSize({
                        labels: [label],
                        style: {
                            ...style,
                            maxWidth: `${spaceWidth}px`,
                            maxHeight: `${availableSpaceHeight}px`,
                        },
                        html,
                    })) ?? {};
                labelMaxHeight = size.maxHeight;
                labelMaxWidth = size.maxWidth;
            } else {
                const size = await getTextSize(label);
                labelMaxHeight = size.height;
                labelMaxWidth = size.width;
                hangingOffset = size.hangingOffset;
            }

            let x = left;
            const y = prevLabelsHeight + d.y0 + padding + hangingOffset;
            const labelWidth = Math.min(labelMaxWidth, spaceWidth);
            const labelHeight = Math.min(labelMaxHeight, availableSpaceHeight);

            if (!labelWidth || y > d.y1) {
                continue;
            }

            switch (align) {
                case 'left': {
                    x = left;
                    break;
                }
                case 'center': {
                    x = Math.max(left, left + (spaceWidth - labelMaxWidth) / 2);
                    break;
                }
                case 'right': {
                    x = Math.max(left, right - labelMaxWidth);
                    break;
                }
            }

            const bottom = y + labelMaxHeight;
            if (!html && bottom > d.y1) {
                continue;
            }

            const item: LabelItem = html
                ? {
                      content: label,
                      x,
                      y,
                      size: {width: labelWidth, height: labelHeight},
                  }
                : {
                      text: await getTextWithElipsis({
                          text: label,
                          getTextWidth: (s) => getTextSize(s).then((value) => value.width),
                          maxWidth: labelWidth,
                      }),
                      x,
                      y,
                      textAnchor: 'start',
                      style,
                      nodeData: d.data,
                  };

            acc.push(item);
            prevLabelsHeight += labelHeight;
            availableSpaceHeight = Math.max(0, availableSpaceHeight - labelHeight);
        }
    }

    return acc;
}

export async function prepareTreemapData(args: {
    resolveFont?: FontResolver;
    series: PreparedTreemapSeries;
    width: number;
    height: number;
}): Promise<PreparedTreemapData> {
    const {series, width, height} = args;

    const parentNodeValues: Record<string, number> = {};
    let dataWithRootNode = series.data.reduce<TreemapSeriesData[]>(
        (acc, d) => {
            const dataChunk = Object.assign({}, d);

            if (!dataChunk.parentId) {
                dataChunk.parentId = series.id;
            }

            if (dataChunk.parentId) {
                parentNodeValues[dataChunk.parentId] =
                    (parentNodeValues[dataChunk.parentId] ?? 0) + (dataChunk.value ?? 0);
            }

            acc.push(dataChunk);

            return acc;
        },
        [{name: series.name, id: series.id}],
    );

    if (series.sorting.enabled) {
        const getSortingValue = (d: TreemapSeriesData) => d.value ?? parentNodeValues[d.id ?? ''];
        const comparator = series.sorting.direction === 'desc' ? descending : ascending;
        dataWithRootNode = sort(dataWithRootNode, (a, b) =>
            comparator(getSortingValue(a), getSortingValue(b)),
        );
    }

    const hierarchy = stratify<TreemapSeriesData>()
        .id((d) => {
            if (d.id) {
                return d.id;
            }

            return Array.isArray(d.name) ? d.name.join() : d.name;
        })
        .parentId((d) => d.parentId)(dataWithRootNode)
        .sum((d) => d.value || 0);
    const treemapInstance = treemap<TreemapSeriesData>();

    switch (series.layoutAlgorithm) {
        case LayoutAlgorithm.Binary: {
            treemapInstance.tile(treemapBinary);
            break;
        }
        case LayoutAlgorithm.Dice: {
            treemapInstance.tile(treemapDice);
            break;
        }
        case LayoutAlgorithm.Slice: {
            treemapInstance.tile(treemapSlice);
            break;
        }
        case LayoutAlgorithm.SliceDice: {
            treemapInstance.tile(treemapSliceDice);
            break;
        }
        case LayoutAlgorithm.Squarify: {
            treemapInstance.tile(treemapSquarify);
            break;
        }
    }

    const root = treemapInstance.size([width, height]).paddingInner((d) => {
        const levelOptions = series.levels?.find((l) => l.index === d.depth + 1);
        return levelOptions?.padding ?? DEFAULT_PADDING;
    })(hierarchy);
    const leaves = root.leaves();
    const colors = new Map(
        leaves.map((d) => [
            d,
            d.data.color || series.levels?.find((l) => l.index === d.depth)?.color || series.color,
        ]),
    );
    let labelData: TreemapLabelData[] = [];
    const htmlLabels: HtmlItem[] = [];

    if (series.dataLabels?.enabled) {
        const {html, style: dataLabelsStyle} = series.dataLabels;
        const labels = await getLabels({
            resolveFont: args.resolveFont,
            data: leaves,
            options: series.dataLabels,
        });

        if (html) {
            const htmlItems = labels.map(
                (l) =>
                    ({
                        style: {
                            ...dataLabelsStyle,
                            maxWidth: (l as HtmlItem).size.width,
                            maxHeight: (l as HtmlItem).size.height,
                            overflow: 'hidden',
                        },
                        ...l,
                    }) as HtmlItem,
            );
            htmlLabels.push(...htmlItems);
        } else {
            labelData = labels as TreemapLabelData[];
        }
    }

    return {
        labelData,
        leaves,
        colors,
        series,
        htmlLabels,
        markers: [],
        getHoverMarkers: () => [],
        annotations: [],
    };
}
