# Axis Types

Choosing the correct axis type is crucial for accurate data representation. This guide covers available axis types and their applications.

The axis type is set like this:

```
// The types are 'linear', 'logarithmic', 'datetime'  or 'category'
xAxis: {
    type: 'linear',
}
```

## Linear Axis

A linear axis distributes values evenly across the axis with constant intervals between tick marks. The distance between 0 and 10 is the same as between 90 and 100.

<div data-chart-example="axis-types/linear"></div>

### Best Use Cases

- General numeric data with uniform distribution
- Comparing absolute differences between values
- Data where proportional visual distance matters
- Most common default choice for numeric data

## Logarithmic Axis

A logarithmic axis uses a logarithmic scale where each interval represents a multiplication factor (typically powers of 10). The distance between 1 and 10 equals the distance between 10 and 100.

<div data-chart-example="axis-types/logarithmic"></div>

### Best Use Cases

- Data spanning multiple orders of magnitude
- Exponential growth patterns (population, viral spread)
- Financial data with percentage-based changes
- Scientific measurements (pH, decibels, earthquake magnitude)
- Comparing relative/proportional changes

### Data Restrictions

Numeric values must be strictly positive. Use `null` for missing points.

{% note info %}

In line and area series, a zero or negative value has no position on a logarithmic Y axis: the series has a gap there with any `nullMode`, while the tooltip still shows the value. `null` follows `nullMode`. With `nullMode: 'zero'`, it contributes zero. In a normal stack, a gap appears only if the resulting cumulative value is zero or negative.

{% endnote %}

Logarithmic X and Y axes now reject nonnumeric point types with an `INVALID_DATA` error. If your data previously used numeric strings, convert them to numbers before passing them to the chart: `'10'` → `10`. Apply this migration to `x` or `y` according to the logarithmic axis. Strings remain supported on category axes.

## DateTime Axis

A datetime axis is specifically designed for temporal data, handling dates and times with appropriate formatting, intervals, and timezone awareness.

<div data-chart-example="axis-types/datetime"></div>

### Best Use Cases

- Time series data
- Historical trends and forecasting
- Event timelines
- Any data with temporal relationships
- Scheduling and calendar visualizations

### Data Restrictions

- **Only Unix timestamps are supported**
- Timestamps must be provided in milliseconds (not seconds)
- Values must be positive integers representing time since Unix epoch (January 1, 1970)
- Other date formats (ISO strings, Date objects) must be converted to timestamps before use

## Category Axis

A category axis displays discrete, non-numeric labels. Each category occupies equal space regardless of any inherent ordering or value.

<div data-chart-example="axis-types/category"></div>

### Best Use Cases

- Nominal data (names, labels, types)
- Ordinal data (ratings, size categories)
- Bar charts comparing distinct groups
- Data without meaningful numeric intervals

### Data Restrictions

- Values are treated as discrete labels, not numbers
- No mathematical interpolation between points
- Order is determined by data order
- Categories must be unique — duplicate values in the categories array will cause unexpected behavior

### Important Notes

- Plotting continuous data on category axis loses interpolation
- Large number of categories may cause readability issues
- Consider grouping or filtering if categories exceed ~20-30 items
