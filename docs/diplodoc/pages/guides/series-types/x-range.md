# X-Range series

An X-Range series draws horizontal intervals between a start and an end value.

## When to use

Use it for task schedules, machine activity, or other durations on a timeline. Use [Bar-Y](bar-y.md) when each bar should start at a common zero baseline.

## Example

<div data-chart-example="series-types/x-range"></div>

## Data

Set `type: 'x-range'`. Each point contains `x0` (start), `x1` (end), and a `y` row or coordinate. Use numeric values on a linear X axis or millisecond timestamps on a datetime axis. For category Y axes, use category names or zero-based indices. Supply the earlier boundary as `x0`.

## Series options

### Grouping

By default, intervals with the same Y value share a row. Set `grouping: true` on each series to give it a separate row within the category.

Each team member has two rows in this sprint schedule. The first shows tasks and the second shows fixes. Each interval represents one ticket.

<div data-chart-example="series-types/x-range-grouping"></div>

Rows follow series order. To place multiple grouped series on the same row, give them the same `groupId`. Intervals on that row can overlap.

Series with `grouping: false` ignore `groupId` and stay centered without reserving a row.

### Row spacing and height

Use `series.options['x-range']` to adjust the spacing and height of all intervals.

- `groupPadding` reserves a fraction of the category height around all its rows (default `0.1`).
- `barPadding` reserves a fraction of each row's height around its intervals (default `0.2`). Override it on a series to make its intervals thinner or thicker while keeping the same center.
- `barMaxWidth` caps interval height in pixels after padding (default 50, minimum 1).

Both padding values range from 0 to 1.

### Appearance

Use `borderRadius`, `borderWidth`, `borderColor`, and `borderDashStyle` for bar borders. Grouped intervals omit the border if it would cover the entire fill vertically.

Set `opacity` on a series or point to control transparency.

## Data labels

Set `dataLabels.enabled: true` to show text inside intervals. Provide a `label` on each point, for example a task name; the series name is not used as a fallback.

## Tooltip

Tooltip values, sorting, and built-in totals use the interval length (`x1 - x0`). A sum of durations does not merge overlapping intervals. See [Tooltip](../tooltip.md) for an example and custom rendering.

## API reference

[XRangeSeries](../../api/Series/X-Range/interfaces/XRangeSeries.md) · [ChartSeriesOptions](../../api/Series/General/interfaces/ChartSeriesOptions.md)
