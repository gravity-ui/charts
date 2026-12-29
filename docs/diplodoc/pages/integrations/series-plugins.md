# Series plugins

Series plugins add visualizations to `@gravity-ui/charts`. Each plugin ships as a separate npm package. Install the package in your application and pass its plugin to each chart that uses the new series.

## Available plugins

- [Boxplot](../guides/series-types/boxplot.md) compares distributions across categories. The `@gravity-ui/charts-boxplot` package exports `boxplotPlugin` for the `boxplot` series type.

## Connect a plugin

First [set up Charts](../get-started.md). Then install the package for the series you need. This example uses Boxplot.

```shell
npm install @gravity-ui/charts-boxplot
```

Import the plugin and pass it in the `plugins` array on `Chart`. Use the new type in `series.data` just like a built-in series.

```tsx
import {Chart} from '@gravity-ui/charts';
import {boxplotPlugin, type BoxplotChartData} from '@gravity-ui/charts-boxplot';

const data: BoxplotChartData = {
  xAxis: {type: 'category', categories: ['Search', 'Details']},
  series: {
    data: [
      {
        type: 'boxplot',
        name: 'Response time, ms',
        data: [
          {x: 'Search', low: 10, q1: 14, median: 18, q3: 22, high: 28, outliers: [48]},
          {x: 'Details', low: 15, q1: 21, median: 26, q3: 34, high: 45},
        ],
      },
    ],
  },
};

export function ResponseTimes() {
  return (
    <div style={{height: 300}}>
      <Chart data={data} plugins={[boxplotPlugin]} />
    </div>
  );
}
```

The plugin applies only to that chart. If you render `ChartTooltipContent` separately, pass it the same `plugins` array.

## Combine plugins

List each plugin once. Each series type must be unique within the chart, including built-in types.

In TypeScript, `BoxplotChartData` covers Boxplot and all built-in series. To derive the configuration type from your own list, use `ChartDataWithPlugins`. Add further plugins to the same array as needed.

```ts
import type {ChartDataWithPlugins} from '@gravity-ui/charts';
import {boxplotPlugin} from '@gravity-ui/charts-boxplot';

const plugins = [boxplotPlugin] as const;
type DashboardData = ChartDataWithPlugins<typeof plugins>;
```

## Load a configuration from JSON

Keep the plugin imports in your application code. The JSON contains only the chart configuration, including the series type and its options.

For [validation and autocomplete](chart-config.md), use the plugin package's extended schema and declarations. For Boxplot, these files include the built-in series as well.

- `@gravity-ui/charts-boxplot/chart-config.schema.json`
- `@gravity-ui/charts-boxplot/chart-config.d.ts`
