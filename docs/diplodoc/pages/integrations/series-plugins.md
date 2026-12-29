# Series plugins

A series plugin adds a chart type to `@gravity-ui/charts`. Each plugin comes in a separate npm package and works only on the charts you pass it to.

## Available plugins

- [Boxplot](../guides/series-types/boxplot.md) — compare distributions across categories with `@gravity-ui/charts-boxplot`.

## Connect a plugin

After you [set up Charts](../get-started.md), install the Boxplot package.

```shell
npm install @gravity-ui/charts-boxplot
```

Pass `boxplotPlugin` to the `plugins` prop on `Chart`. You can now use `type: 'boxplot'` in `series.data`. In TypeScript, `BoxplotChartData` covers both Boxplot and the built-in series.

```tsx
import {Chart} from '@gravity-ui/charts';
import {boxplotPlugin, type BoxplotChartData} from '@gravity-ui/charts-boxplot';

export function CreatureSpeed({data}: {data: BoxplotChartData}) {
  return <Chart data={data} plugins={[boxplotPlugin]} />;
}
```

The example below compares creature speeds across seven tiers in Heroes of Might and Magic III. Open **Code** to see the complete configuration, including the [five values for each box](../guides/series-types/boxplot.md#data).

<div data-chart-example="series-types/boxplot"></div>

{% note info %}

Inside a tooltip renderer, `<ChartTooltipContent {...args} />` inherits the chart’s plugins. Pass the same `plugins` array to standalone `ChartTooltipContent` and to `getDefaultTooltipHeaderFormat({seriesData, plugins})`.

{% endnote %}

## Use multiple series

Pass each plugin once, even if several series use it. For example, to compare base and upgraded creatures, add two `boxplot` series to the configuration and keep `plugins={[boxplotPlugin]}`.

To combine plugins, add them to the same array. Each plugin must use a distinct series type that doesn’t conflict with a built-in type. Use `ChartDataWithPlugins` to keep the TypeScript configuration type in sync with the array.

```ts
import type {ChartDataWithPlugins} from '@gravity-ui/charts';
import {boxplotPlugin} from '@gravity-ui/charts-boxplot';

const plugins = [boxplotPlugin] as const;
type DashboardData = ChartDataWithPlugins<typeof plugins>;
```

## Use a JSON configuration

Store the series type, data and options in JSON. Import the plugin in your application and pass it to `Chart` when you render the configuration.

For [validation and autocomplete](chart-config.md), the Boxplot package provides two files that cover both Boxplot and the built-in series.

- `@gravity-ui/charts-boxplot/chart-config.schema.json` for JSON validation.
- `@gravity-ui/charts-boxplot/chart-config.d.ts` for TypeScript autocomplete in Monaco.
