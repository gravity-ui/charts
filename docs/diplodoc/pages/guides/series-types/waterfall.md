# Waterfall series

Use a waterfall to show how successive gains and losses explain a closing balance. Each change starts where the previous one ended. A subtotal marks the balance at an intermediate step, and a total shows the closing balance. Both extend from zero. For independent values, use [Bar-X](bar-x.md).

## Example

Sales bring cash to 100 in March. Purchases take the balance below zero to −30 in June, and a refund brings the closing balance to −20. Select a legend item to explore the changes that contribute to those balances.

<div data-chart-example="series-types/waterfall"></div>

Supply points in the order in which the changes occur. On a category axis, use the category names as `x` values.

```js
{
    type: 'waterfall',
    name: 'Cash balance',
    subtotal: {name: 'Quarter end', color: '#6086c7'},
    data: [
        {x: 'Sales', y: 100},
        {x: 'March', role: 'subtotal'},
        {x: 'Purchases', y: -130},
        {x: 'June', role: 'subtotal'},
        {x: 'Refund', y: 10},
        {x: 'Closing', role: 'total'},
    ],
}
```

## Data

A chart supports at most one waterfall series.

- For a **change**, supply a signed `y`. You can omit `role` or set it to `'change'`.
- For a **subtotal**, set `role: 'subtotal'`. The chart calculates the balance from all preceding visible changes, even across earlier subtotals. You can omit `y`.
- For a **total**, set `role: 'total'`.

{% note info %}

The boolean `total` flag is deprecated. Replace `total: true` with `role: 'total'`. For `total: false`, remove the flag or set `role: 'change'`.

Totals and subtotals show the running balance even when `y` is omitted or set to `null`. The chart skips changes with `y: null` by default. Set `nullMode: 'zero'` to include those changes as zero.

{% endnote %}

## Colors

Set `positiveColor` for increases and `negativeColor` for decreases. Totals use the series `color`, which defaults to a palette color. Subtotals inherit the total color. Set `subtotal.color` to distinguish quarter-end balances from the closing balance. See [Colors](../colors.md) for palette configuration.

To highlight one checkpoint, set its point color. The legend swatch keeps the group color.

```js
{x: 'June', role: 'subtotal', color: '#365891'}
```

## Legend

Enable the chart legend with `legend.enabled: true`. On the series, `legend.itemText` accepts names for `positive`, `negative`, and `totals`.

Subtotals share a legend entry. Set `subtotal.name` to name both the legend entry and tooltip row. The default is `Subtotal`. Use `subtotal.legend.itemText` to give the legend entry its own label.

Hiding subtotals through the legend removes their columns and preserves the closing balance. Hiding increases or decreases recalculates every visible balance. Set `subtotal.legend.enabled: false` to keep the subtotal columns visible without a legend toggle. See [Legend](../legend.md) for selection behavior and layout.

## Label quarter-end balances

To label only checkpoints, turn off series labels and enable subtotal labels.

```js
dataLabels: {enabled: false},
subtotal: {dataLabels: {enabled: true}},
```

Subtotal labels inherit the series label format. Set `subtotal.dataLabels.format` to format checkpoint balances separately. To label a single point, set its `dataLabels.enabled` and, optionally, its `label`. See [Per-point override](../data-labels.md#per-point-override).

## Tooltip

Subtotal tooltips inherit the series tooltip settings. Use `subtotal.tooltip.valueFormat` to format the balance, or set `subtotal.tooltip.enabled: false` to hide the subtotal row. A point’s `tooltip.enabled` overrides the group setting.

Change points show their own value and the running balance. Custom tooltips can read the computed balance from `subTotal`.

## Data label placement

<a id="data-label-placement"></a>

Labels are enabled by default and appear outside the value end. Use adaptive placement to move a label inside when it would extend beyond the plot. In this example, the opening balance is labeled above its column, while the refund and closing balance labels move inside near the lower edge.

<div data-chart-example="data-labels/waterfall-placement"></div>

```js
dataLabels: {
    placement: 'auto',
    placementFallback: 'hide',
}
```

With `'auto'`, the chart tries `'outside'` first, then `'inside-end'`. Pass an array to choose which positions to try and in what order.

- `'outside'` places the label beyond the value end.
- `'inside-end'` places the label inside the visible column, near the value end.
- `'inside-center'` centers the label in the visible column.

Every candidate must fit within the plot. Inside candidates must also fit within the visible column, with `dataLabels.padding` at both ends along the Y axis.

With `placement` set, `placementFallback` controls what happens when no candidate fits. The default `'show'` shifts the first candidate into the plot. Set `'hide'` to omit the label.

To label only the total, disable labels for the series and enable the label on the total point. See [Per-point override](../data-labels.md#per-point-override).

{% note info %}

With an automatic Y-axis minimum, set `yAxis[0].padding.min` to a size such as `'16px'` to reserve room for labels below the lowest value.

{% endnote %}

## Connectors

Connector lines show where the next change starts. To hide them, set `connectors.enabled: false` on the series.

## API reference

[WaterfallSeries](../../api/Series/Waterfall/interfaces/WaterfallSeries.md) · [ChartSeriesOptions](../../api/Series/General/interfaces/ChartSeriesOptions.md)
