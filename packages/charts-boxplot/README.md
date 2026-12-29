# @gravity-ui/charts-boxplot

Compare distributions on a category X axis and a linear Y axis. Compute the five statistics and any outliers in the data source.

```tsx
import {Chart} from '@gravity-ui/charts';
import {boxplotPlugin, type BoxplotChartData} from '@gravity-ui/charts-boxplot';

const data: BoxplotChartData = {
  xAxis: {type: 'category', categories: ['Search']},
  series: {
    options: {boxplot: {borderRadius: 4}},
    data: [
      {
        type: 'boxplot',
        name: 'Response time',
        data: [{x: 'Search', low: 10, q1: 14, median: 18, q3: 22, high: 28, outliers: [48]}],
      },
    ],
  },
};

<Chart data={data} plugins={[boxplotPlugin]} />;
```

Each chart owns its plugin list. Import `ChartConfig` from `@gravity-ui/charts-boxplot/chart-config.d.ts` for JSON data and use `@gravity-ui/charts-boxplot/chart-config.schema.json` for validation. Both include built-in series.

Run `npm run build` in the Charts repository root to build Charts and this package together.
