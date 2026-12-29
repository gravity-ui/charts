# Boxplot series

Use a box plot to compare distributions across categories. In this example, Search has the lowest median response time. One request took 48 ms, well above the upper whisker at 28 ms.

## Example

<div data-chart-example="series-types/boxplot"></div>

## Connect the plugin

Install `@gravity-ui/charts-boxplot` alongside `@gravity-ui/charts`. Pass the plugin to each chart that uses the series. The data can be loaded from JSON.

```tsx
import {Chart} from '@gravity-ui/charts';
import {boxplotPlugin, type BoxplotChartData} from '@gravity-ui/charts-boxplot';

const data: BoxplotChartData = {
  xAxis: {type: 'category', categories: ['Search']},
  series: {
    data: [
      {
        type: 'boxplot',
        name: 'Response time',
        data: [{x: 'Search', low: 10, q1: 14, median: 18, q3: 22, high: 28}],
      },
    ],
  },
};

<Chart data={data} plugins={[boxplotPlugin]} />;
```

Compute the statistics in your data source. Each point needs five finite numbers in ascending order, with ties allowed. The box spans `q1` to `q3`, the line marks `median` and the whiskers end at `low` and `high`. When both quartiles coincide, the line remains visible.

Use a category X axis with unique names. Set `x` to a name or its zero-based index. Supply at most one point per category in a series. Use a linear Y axis and select it with `series.data[i].yAxis` if you have several.

## Compare groups

Add one series per group. Visible series on the same axis get adjacent slots in input order. Omit a point to leave its slot empty. Hiding a series through the legend frees its slot in every category.

Set these options under `series.options.boxplot`.

- `groupPadding` and `barPadding` reserve space between groups and boxes as fractions from 0 to 1. The defaults are 0.1 and 0.2.
- `barMaxWidth` caps the width at 50 px by default.
- `borderWidth` and `borderRadius` set the box outline and corner radius in pixels. An individual series can override `borderRadius`, including with zero.
- `median.lineColor` and `median.lineWidth` style the median.
- `whiskers.lineWidth` styles the stems and caps. Set `whiskers.capWidth` in pixels or as a percentage of the box width. Caps span at most the width of the box. The default is `'50%'`.

## Label a statistic

Set `dataLabels.enabled` on the series to show the median beside each box. Select `low`, `q1`, `median`, `q3` or `high` with `dataLabels.statistic`. Whisker labels appear beyond the caps when space permits. You can override visibility on each point.

## Show outliers

Add `outliers` to the point as an array of numbers strictly below `low` or above `high`. Every value contributes to the automatic Y range. Omit the field or pass an empty array to draw no markers. Use `series.options.boxplot.outliers.marker` to set the symbol, radius, fill color and border.

Hover over a marker to see its value alongside the five statistics. In tooltip chunks and click targets, `outlierIndex` identifies the value in the original array. Coincident markers produce separate targets in paint order, topmost first. Pass the same `plugins` list to `ChartTooltipContent` when rendering a tooltip independently.
