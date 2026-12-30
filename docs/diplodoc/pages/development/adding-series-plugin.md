# Adding a series plugin

A plugin owns its data preparation, geometry, rendering, defaults, and interaction. This example adds circles positioned in plot-relative pixels; axes and other capabilities can be added later.

Keep the series implementation in `src/plugins/<type>/`. Define its config, point data, chart-level options, and public tooltip chunk in `public-types.ts`. Use `prepared-series.ts` for the prepared series and `types.ts` for geometry and prepared tooltip payloads.

{% note info %}

The walkthrough adds a built-in series. To ship a series separately, follow [Connect an external plugin](#external-plugin).

{% endnote %}

## 1. Define the configuration

Create `src/plugins/sample/public-types.ts`:

```typescript
import type {BaseSeries, BaseSeriesData, BaseSeriesLegend} from '~core/types/chart/base';

export interface SamplePoint extends BaseSeriesData {
  at: number;
  amount: number;
}

export interface SampleSeries extends BaseSeries {
  type: 'sample';
  name?: string;
  legend?: BaseSeriesLegend;
  data: SamplePoint[];
}
```

Keep specialized settings on this type. Add fields to `Base*` only when every series implements them.

## 2. Prepare and render

Create `src/plugins/sample/prepared-series.ts`. Shared chart code requires this metadata even when the legend is disabled:

```typescript
import type {BasePreparedSeries} from '~core/series/types';
import type {SampleSeries} from './public-types';

export interface PreparedSampleSeries extends BasePreparedSeries {
  type: SampleSeries['type'];
  data: SampleSeries['data'];
}
```

Then create `src/plugins/sample/index.ts`:

```typescript
import {select} from 'd3-selection';
import {defineSeriesPlugin} from '~core/series/seriesRegistry';
import {prepareLegendSymbol} from '~core/series/utils';
import {getUniqId} from '~core/utils/misc';
import type {SampleSeries} from './public-types';
import type {PreparedSampleSeries} from './prepared-series';

interface SampleShape {
  x: number;
  y: number;
  color: string;
}

export const samplePlugin = defineSeriesPlugin<{
  raw: SampleSeries;
  prepared: PreparedSampleSeries;
  shape: SampleShape;
}>()({
  type: 'sample',
  series: {
    prepare: ({series, colorScale, legend}) =>
      series.map((raw) => {
        const name = raw.name ?? 'Samples';
        return {
          type: raw.type,
          data: raw.data,
          id: getUniqId(),
          name,
          color: colorScale(name),
          visible: raw.visible ?? true,
          legend: {
            enabled: raw.legend?.enabled ?? legend.enabled,
            groupId: raw.legend?.groupId ?? getUniqId(),
            itemText: raw.legend?.itemText ?? name,
            source: raw.legend,
            symbol: prepareLegendSymbol({}),
          },
          cursor: raw.cursor ?? null,
          tooltip: raw.tooltip,
          custom: raw.custom,
        };
      }),
  },
  layers: {
    prepareData: ({series}) => ({
      renderData: series.flatMap((s) =>
        s.data.map((point) => ({
          x: point.at,
          y: point.amount,
          color: s.color,
          htmlLabels: [],
          markers: [],
          annotations: [],
          getHoverMarkers: () => [],
        })),
      ),
    }),
    render: ({plot, renderData}) => {
      select(plot)
        .selectAll<SVGCircleElement, SampleShape>('circle')
        .data(renderData)
        .join('circle')
        .attr('cx', (point) => point.x)
        .attr('cy', (point) => point.y)
        .attr('r', 3)
        .attr('fill', (point) => point.color);
      return () => plot.replaceChildren();
    },
  },
});
```

Use chart-unique prepared IDs across layers. Preserve an explicit ID if your series config provides one. A stable `legend.groupId` preserves selection across data updates.

Keep raw configuration and original points intact. Store derived values separately; use `withSourcePoint` for derived point copies and `getSourcePoint` for nested callback payloads. Hoist reusable calculations and DOM measurements out of point loops.

## 3. Connect the type

- Add `SampleSeries` to `ChartSeries` and `SamplePoint` to `ChartSeriesData` in `src/core/types/chart/series.ts`.
- Re-export `SampleSeries` and `SamplePoint` with `export type` from `src/core/types/index.ts`. Add the identifier to `src/core/constants/chart-types.ts`.
- Import and include `PreparedSampleSeries` in `PreparedSeries` in `src/core/series/types.ts`.
- If the series supplies tooltip chunks, add its public chunk to `TooltipDataChunk` and re-export it from `src/core/types/chart/tooltip.ts`.
- Import `samplePlugin` and call `registerSeriesPlugin(samplePlugin)` in `src/plugins/index.ts`. Import any plugin styles from its own entry point.

After these changes, a chart can use:

```typescript
{
  series: {
    data: [{type: 'sample', name: 'Orders', data: [{at: 40, amount: 30}, {at: 80, amount: 60}]}],
  },
}
```

Declare namespace options as an exported type in the plugin’s `public-types.ts`. Reference the type from `ChartSeriesOptions` and use `Pick<ChartSeriesOptions, 'sample'>` as `options` in the plugin’s type map. Plugins with no chart-level options, such as Sankey, omit `options` from the type map.

Export the chart-level options from `docs/src/Series/<Type>/index.ts` so TypeDoc can link to their fields.

Define defaults in the plugin’s `defaults.ts` and assign them to `series.optionsDefaults`. Keep the defaults immutable.

`series.validate` and `series.prepare` receive the raw user options, which may be absent. Use `series.validate` to check supplied values and `series.prepare` to resolve preparation fallbacks.

Layer preparation and rendering receive options with the nested defaults merged in. Handle a missing namespace when the plugin has no defaults.

### Connect an external plugin {#external-plugin}

An external package can add a series to individual charts. Each chart combines its own plugins with the built-in types, so two charts can use different implementations of the same external type.

Import `defineSeriesPlugin`, `BasePreparedSeries`, `prepareLegendSymbol`, and `getUniqId` from `@gravity-ui/charts/core`. Export the descriptor with `defineSeriesPlugin<SampleTypes>(descriptor)`. The type argument maps `raw`, `prepared`, and `shape` to your types. If the plugin has chart-level options, declare them under its own key, for example `options: {sample: SampleOptions}`.

Give the raw series a `data` array and a single string literal `type`. Choose a nonempty name without whitespace that is unique within the chart. Built-in types, `dataLabels`, `prototype`, and property names of `Object.prototype` are reserved.

Pass the same descriptor to each chart that uses it. Reuse it across renders to preserve the chart’s selection.

```tsx
import {Chart, type ChartDataWithPlugins} from '@gravity-ui/charts';
import {samplePlugin} from './sample';

const plugins = [samplePlugin] as const;
const data: ChartDataWithPlugins<typeof plugins> = {
  series: {data: [{type: 'sample', data: [{at: 40, amount: 30}]}]},
};

export function SampleChart() {
  return <Chart data={data} plugins={plugins} />;
}
```

Inside a tooltip renderer, `<ChartTooltipContent {...args} />` inherits the chart’s plugins. Pass the same list to standalone `ChartTooltipContent` and `getDefaultTooltipHeaderFormat`.

#### Work with external series data

For an axis header, `tooltip.header.getValue` reads `item.data` and `item.series` from raw data, prepared data, and tooltip rows. Return the same coordinate in each case so the chart can align rows and choose a date format. Keep `distance`, `selectable`, and `getChunkAtX` on lookup candidates only. The chart removes these fields before calling display hooks.

Keep a reference to the original point when preparing shapes. If the tooltip uses different data, return the original point and series from `interaction.getClosestItem` for `chart.getClosest(position, {mode: 'tooltip'})`. Public events expose only `type`, `id`, `name`, and `custom` on the series.

When checking other series in `allSeries`, use `isSeriesOfType(item, 'sample')` from `@gravity-ui/charts/core` before reading type-specific fields. The list contains raw series in `series.validate` and visible prepared series in `layers.prepareData`.

## 4. Add capabilities as needed

Use `renderDataLabels` for prepared SVG labels. It applies the hanging baseline and keeps labels from intercepting pointer events or being selected. Compute label `y` for that baseline, as `preparePointDataLabels` does.

Core applies `formats.number.lang` to `dataLabels.format` and `tooltip.valueFormat` when they have no language of their own. For additional number formats, use `chartNumberFormat?.lang` as the fallback in `series.prepare`. For formats read at shape time, such as stack labels from `seriesOptions`, use the same fallback in `layers.prepareData`. Built-in plugins can use the internal `resolveValueFormatLang` helper.

- Add `markers`, `annotations`, `htmlLabels`, and `getHoverMarkers` to each shape or to a shared `SeriesShapeGroup`. Lower layers receive these label layouts in `otherLayers`. Draw layer-wide `svgLabels` in `labelsPlot`.
- To keep HTML labels in sync with inactive shapes, set each label’s `hoverKey` to the same series ID or point object as its shape and call `onHoverStateChange?.(state)` from the hover handler, passing `null` when hover ends.
- Tooltip and nearest-point hooks receive the entries from `renderData` or the group's `shapes` array. Declare `shapeGroup` in the type map if your renderer receives a group. Tooltip preparation returns chunks with prepared series. If the series is part of the public config, display hooks also accept the public chunks passed to `ChartTooltipContent`.
- **Interaction:** independently implement `prepareNearestData` for chart queries and `getTargetElements` for painted SVG targets. Return original points; use `getClosestItem` for composite selections. Include permanent markers and exclude hover markers and labels.
- **Axes:** `axes: true` enables scalar X/Y coordinates; [SeriesAxes](https://github.com/gravity-ui/charts/blob/main/src/core/series/axis-contract.ts) supports custom domains and ticks. Guard absent scales, choose the series' Y axis (default `0`), and add the split plot's top once to projected Y. Reuse `getXValue`/`getYValue` from `core/shapes/utils.ts`.
- **Layout and viewport:** use `layers.getKey` for independent layers and `layers.getClipMode` for clipping. Provide `layers.prepareGradientGeometry` for full-series paint references.
- **Zoom:** declare supported directions in `zoom`. Use `zoom.filterData` for custom filtering. When selection depends on peer series, `zoom.filterData` receives them in `seriesGroup` before viewport filtering, with their current legend visibility.
- **Color scales:** provide `colorScale.getValue` to extract a raw point's value for the continuous color domain. Core converts the value to a number; the ordinal `colorScale` passed to `series.prepare` supplies series colors separately.

`tooltip.prepareData` returns either selected `{chunks}` or `{xLookupPoints}` for core X-column selection. Preserve formatter fields in every lookup point. Mark at most one chunk `closest`; when `measureDistance` is true, measure distance to drawn geometry for that chunk and every lookup point. Define `rows`, optional `getValue`, `header`, and `getValueFormatContext` for content and formatting. Keep the user's `tooltip.valueFormat` as is in `series.prepare`, and put a value format inferred from the axis type into the prepared `defaultTooltipValueFormat`: the tooltip falls back to it only when no `tooltip.valueFormat` applies, the chart-level one included.

Return only points that can participate in the tooltip. When a point has no value to display, omit it from `chunks` or `xLookupPoints` so hover and click use the same candidates.

Preparation may run for several layers and slider previews. Core calls render cleanup before container reuse or unmounting. Register delayed DOM work during rendering and respect `signal`; see [SeriesPlugin](https://github.com/gravity-ui/charts/blob/main/src/core/series/plugin.ts). Derive extracted hook arguments from `Parameters<SeriesPlugin<…>['layers']['prepareData']>[0]` to reuse the type map.

The [custom-plugin fixture](https://github.com/gravity-ui/charts/blob/main/src/core/series/__tests__/fixtures/custom-plugin.ts) shows how grouped shapes can drive rendering, tooltip selection, and interaction.

### Axis domains

Use `getData` for custom coordinates or domains. This interval plugin supplies both X endpoints and uses scalar extraction for Y.

```typescript
axes: {
    x: {
        getData: ({series}) => ({
            values: series.flatMap((item) =>
                item.data.flatMap((point) => [point.start, point.end]),
            ),
        }),
    },
},
```

Return original coordinates in `values`. Supply `domainValues` when the domain needs different values, such as stack sums or cumulative totals. Omitting `domainValues` uses the coordinates. Omitting `values` uses scalar extraction. An empty array excludes that contribution.

Core supplies the plugin's series in order for the current axis. It selects visible series and uses all series on that axis when every series is hidden.

Declare baselines, band reserves, grid, and padding defaults through [SeriesAxis](https://github.com/gravity-ui/charts/blob/main/src/core/series/axis-contract.ts). Use optional `getFixedDomain` for bounds imposed by configuration and `getTicks` for exceptional ticks. Core combines requests, builds scales, and handles label collisions.

### Axis padding

Implement `measureBounds` when a series needs space for geometry such as markers or outside labels. It receives visible prepared series and preliminary scales. Return pixel distances from each projected anchor to the edges of its geometry. Core combines the measurements and expands free domain boundaries.

Mark geometry that can use a placement fallback, such as outside labels, as `optional`. If the fit uses too much space, core retries with required measurements only. If those still exceed the available space, core scales down their combined padding.

`expandableAxes` identifies the X and Y boundaries that can move. A missing `min` or `max` means that end is fixed. Each edge's `autoPadding` flag indicates whether the axis requests automatic padding there. A plugin can use that flag to measure markers only when automatic padding is enabled.

## 5. Verify and document

Test supported behavior through `Chart`: mixed series, legend selection, original-point callbacks, data replacement, resize, and cleanup. Reuse existing boundary tests; check any new layout math with empty, zero, oversized, and negative space. Test registration in isolation from Jest's built-in setup.

Run type checking, focused tests, Docker visual checks, and `npm run test:chart-config`; inspect changed snapshots, the standalone declaration, and JSON Schema. Add a Storybook story and a guide with a live `docs/examples` example for the supported configuration; see [Local development](../development.md#documentation-examples).

Keep series-specific decisions inside plugins. Extend the contract when necessary rather than adding series-name branches to shared runtime.
