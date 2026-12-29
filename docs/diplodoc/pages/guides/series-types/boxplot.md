# Boxplot series

A box plot helps you compare the center and spread of values across categories. The box spans the middle 50% of observations, and the line inside marks the median. Whiskers extend to the lower and upper limits you supply. Individual markers show outliers beyond those limits.

{% note info %}

Boxplot is distributed separately from `@gravity-ui/charts`. [Connect the `@gravity-ui/charts-boxplot` plugin](../../integrations/series-plugins.md#connect-a-plugin) to use this series.

{% endnote %}

## When to use

Use a box plot to compare groups when a single average would hide how much the values vary.

## Example

Each box shows the speed of 18 creatures from one tier in Heroes of Might and Magic III, including base and upgraded forms from nine factions. Tiers 2 through 5 share a median speed of 6. Tier 7 has the widest spread and a median of 11.

Hover over the dot above Tier 3 to see the Dragon Fly’s speed of 13 alongside the five summary values.

<div data-chart-example="series-types/boxplot"></div>

## Data

Set `type: 'boxplot'`. Use a [category X axis](../axes/axis-types.md) with unique names and a linear Y axis. Each series can supply one box per category. Set `x` to the category name or its zero-based index.

Calculate the statistics before passing the data to the chart. Each point needs five finite numbers that satisfy `low ≤ q1 ≤ median ≤ q3 ≤ high`.

- `low` and `high` are the lower and upper whisker endpoints.
- `q1` and `q3` are the first and third quartiles.
- `median` is the middle value.

```js
{x: 'Tier 3', low: 3, q1: 5, median: 6, q3: 7, high: 9, outliers: [13]}
```

If `q1` and `q3` coincide, the median remains visible as a line.

### Outliers

Use the optional `outliers` array for values strictly below `low` or above `high`. Each value adds a marker and contributes to the automatic Y range. Omit the array or pass `[]` to draw no markers.

In the example, two Tier 5 creatures have a speed of 11. Both values appear in `outliers`, so their markers overlap.

{% note info %}

Boxplot does not support drag-to-zoom. Including it in a mixed chart disables drag-to-zoom for the whole chart.

{% endnote %}

## Series options

### Grouping and spacing

Add one series per group to compare boxes side by side, for example base and upgraded creatures. Within each plot, visible series appear in input order, even when they use different Y axes. A missing point leaves an empty slot. Hiding a series through the [legend](../legend.md) frees its slot in every category.

Set spacing and width in `series.options.boxplot`.

- `groupPadding` reserves space between categories (default `0.1`).
- `barPadding` reserves space between boxes in a category (default `0.2`).
- `barMaxWidth` limits the width of each box in pixels (default `50`, minimum `1`).

Both padding values range from 0 to 1.

### Appearance

Use `series.options.boxplot` to style all boxes.

- `borderWidth` and `borderRadius` set the outline width and corner radius in pixels. Set `borderRadius` on a series to override the shared radius. Use `0` for square corners.
- `median.lineColor` and `median.lineWidth` style the median line.
- `whiskers.lineWidth` sets the stroke width of the whiskers and caps. Set `whiskers.capWidth` in pixels or as a percentage of the box width (default `'50%'`). Caps cannot exceed the box width.
- `outliers.marker` sets the marker symbol, radius, fill color and border.

## Data labels

Set `dataLabels.enabled: true` on the series and provide a string or number in each point’s `label`. For example, you can show the sample size above the upper whisker.

```js
{x: 'Tier 3', low: 3, q1: 5, median: 6, q3: 7, high: 9, label: 'n = 18'}
```

The chart skips the label if you omit `label` or if it doesn’t fit above the whisker. You can override `dataLabels.enabled` on individual points.

## Tooltip

The [tooltip](../tooltip.md) shows the five summary values for each series in the category. Hovering over an outlier adds its value to the corresponding series.

In tooltip chunks and [click targets](../chart-interactions.md), `outlierIndex` identifies the marker in the original `outliers` array. Coincident markers produce separate targets, topmost first.

### Translate tooltip labels {#translate-tooltip-labels}

`Min` and `Max` show the whisker endpoints (`low` and `high`). Outliers can fall outside this range. The plugin registers all six labels in the `ChartsBoxplot` keyset in English and Russian.

To add a language, import the plugin before registering its translations. This example adds Spanish labels for charts wrapped in `<LangProvider lang="es">`.

```ts
import {addLanguageKeysets} from '@gravity-ui/uikit/i18n';
import '@gravity-ui/charts-boxplot';
import type {PartialKeysets} from '@gravity-ui/charts-boxplot';

addLanguageKeysets<PartialKeysets>('es', {
  ChartsBoxplot: {
    label_high: 'Límite superior',
    label_q3: 'Q3',
    label_median: 'Mediana',
    label_q1: 'Q1',
    label_low: 'Límite inferior',
    label_outlier: 'Valor atípico',
  },
});
```

Omitted labels use the provider’s [fallback language](../localization.md). To replace English or Russian labels, use `Keysets` from `@gravity-ui/charts-boxplot` and supply all six keys for that language.

## API reference

The [plugin types](https://github.com/gravity-ui/charts/blob/main/packages/charts-boxplot/src/public-types.ts) define `BoxplotSeries`, `BoxplotSeriesData` and `BoxplotSeriesOptions`.
