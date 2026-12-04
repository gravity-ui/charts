# Adding a series plugin

A plugin owns its data preparation, geometry, rendering, defaults, and interaction. This example adds circles positioned in plot-relative pixels; axes and other capabilities can be added later.

{% note info %}

This guide covers adding a type to this repository. External registration and selective imports are not yet supported.

{% endnote %}

## 1. Define the configuration

Create `src/core/types/chart/sample.ts`:

```typescript
import type {BaseSeries, BaseSeriesLegend} from './base';

export interface SampleSeries extends BaseSeries {
  type: 'sample';
  name?: string;
  legend?: BaseSeriesLegend;
  data: {at: number; amount: number}[];
}
```

Keep specialized settings on this type. Add fields to `Base*` only when every series implements them.

## 2. Prepare and render

Create `src/plugins/sample/prepared-series.ts`. Shared chart code requires this metadata even when the legend is disabled:

```typescript
import type {BasePreparedSeries} from '~core/series/types';
import type {SampleSeries} from '../../types';

export interface PreparedSampleSeries extends BasePreparedSeries {
  type: SampleSeries['type'];
  data: SampleSeries['data'];
}
```

Then create `src/plugins/sample/index.ts`:

```typescript
import {select} from 'd3-selection';
import type {SeriesPlugin} from '~core/series/plugin';
import {prepareSeriesMetadata} from '~core/series/prepare-series-metadata';
import type {SampleSeries} from '../../types';
import type {PreparedSampleSeries} from './prepared-series';

interface SampleShape {
  x: number;
  y: number;
  color: string;
}

export const samplePlugin = {
  type: 'sample',
  series: {
    prepare: ({series, colorScale, legend}) =>
      series.map((raw) => ({
        ...prepareSeriesMetadata({series: raw, color: colorScale(raw.name ?? ''), legend}),
        type: raw.type,
        data: raw.data,
      })),
  },
  layers: {
    prepareData: ({series}) => ({
      renderData: series.flatMap((s) =>
        s.data.map((point) => ({x: point.at, y: point.amount, color: s.color})),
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
} satisfies SeriesPlugin<{
  raw: SampleSeries;
  prepared: PreparedSampleSeries;
  shape: SampleShape;
}>;
```

`prepareSeriesMetadata` supplies common defaults and chart-unique IDs, retaining an explicit ID when the raw type provides one. Pass a resolved `symbol` for a custom legend symbol. A stable `legend.groupId` preserves selection across data updates.

Keep raw configuration and original points intact. Store derived values separately; use `withSourcePoint` for derived point copies and `getSourcePoint` for nested callback payloads. Hoist reusable calculations and DOM measurements out of point loops.

## 3. Connect the type

- Add `SampleSeries` to `ChartSeries` and `SampleSeries['data'][number]` to `ChartSeriesData` in `src/core/types/chart/series.ts`.
- Export the config type from `src/core/types/index.ts`; add the identifier to `src/core/constants/chart-types.ts`.
- Import and include `PreparedSampleSeries` in `PreparedSeries` in `src/core/series/types.ts`.
- Import `samplePlugin` and call `registerSeriesPlugin(samplePlugin)` in `src/plugins/index.ts`. Import any plugin styles from its own entry point.

After these changes, a chart can use:

```typescript
{
  series: {
    data: [{type: 'sample', name: 'Orders', data: [{at: 40, amount: 30}, {at: 80, amount: 60}]}],
  },
}
```

For namespace options, extend `ChartSeriesOptions`, add `options` to the plugin's type map, and define defaults in the plugin’s `defaults.ts`. Assign them to `series.optionsDefaults`. Layer preparation and rendering receive nested defaults merged with user options; `series.prepare` receives raw options and resolves its own fallbacks. Keep defaults immutable.

## 4. Add capabilities as needed

Use `renderDataLabels` for prepared SVG labels. It applies the hanging baseline and keeps labels from intercepting pointer events or being selected. Compute label `y` for that baseline, as `preparePointDataLabels` does.

- **Labels and markers:** return `markers`, `annotations`, `htmlLabels`, and `getHoverMarkers` for core rendering. These can accompany empty `renderData`. Reserve label groups through `labelLayout`; lower layers receive them as `otherLabelLayouts`. Draw layer-wide `svgLabels` in `labelsPlot`.
- **Tooltip:** return explicit `lookupItems` from `layers.prepareData`. Their payload type defaults to the geometry type; core never copies `renderData` into lookup output. Declare `lookupItem` when the types differ. Tooltip and interaction share this lookup output, while every tooltip chunk uses the plugin's prepared series.
- **Interaction:** independently implement `prepareNearestData` for chart queries and `getTargetElements` for painted SVG targets. Return original points; use `getClosestItem` for composite selections. Include permanent markers and exclude hover markers and labels.
- **Axes:** `axes: true` enables scalar X/Y coordinates; [SeriesAxes](https://github.com/gravity-ui/charts/blob/main/src/core/series/axis-contract.ts) supports custom domains and ticks. Guard absent scales, choose the series' Y axis (default `0`), and add the split plot's top once to projected Y. Reuse `getXValue`/`getYValue` from `core/shapes/utils.ts`.
- **Layout and viewport:** use `layers.getKey` for independent layers and `layers.getClipMode` for clipping. Provide `layers.prepareGradientGeometry` for full-series paint references.
- **Zoom:** declare supported directions in `zoom`. Use `filterPoints` for custom filtering. When selection depends on peer series, `zoom.filterData` receives them in `seriesGroup` before viewport filtering, with their current legend visibility.
- **Color scales:** provide `colorScale.getValue` to extract a raw point's value for the continuous color domain. Core converts the value to a number; the ordinal `colorScale` passed to `series.prepare` supplies series colors separately.

`tooltip.prepareData` returns either selected `{chunks}` or `{xLookupPoints}` for core X-column selection. Preserve formatter fields in every lookup point. Mark at most one chunk `closest`; when `measureDistance` is true, measure distance to drawn geometry for that chunk and every lookup point. Define `rows`, optional `getValue`, `header`, and `getValueFormatContext` for content and formatting.

Preparation may run for several layers and slider previews. Core calls render cleanup before container reuse or unmounting. Register delayed DOM work during rendering and respect `signal`; see [SeriesPlugin](https://github.com/gravity-ui/charts/blob/main/src/core/series/plugin.ts). Derive extracted hook arguments from `Parameters<SeriesPlugin<…>['layers']['prepareData']>[0]` to reuse the type map.

The [custom-plugin fixture](https://github.com/gravity-ui/charts/blob/main/src/core/series/__tests__/fixtures/custom-plugin.ts) demonstrates separate render/lookup payloads, validation, tooltip, and interaction.

### Axis padding

Implement `measureBounds` when a series needs space for geometry such as markers or outside labels. It receives visible prepared series and preliminary scales. Return pixel distances from each projected anchor to the edges of its geometry. Core combines the measurements and expands free domain boundaries.

Mark geometry that can use a placement fallback, such as outside labels, as `optional`. If the fit uses too much space, core retries with required measurements only. If those still exceed the available space, core scales down their combined padding.

`expandableAxes` identifies the X and Y boundaries that can move. A missing `min` or `max` means that end is fixed. Each edge's `autoPadding` flag indicates whether the axis requests automatic padding there. A plugin can use that flag to measure markers only when automatic padding is enabled.

## 5. Verify and document

Test supported behavior through `Chart`: mixed series, legend selection, original-point callbacks, data replacement, resize, and cleanup. Reuse existing boundary tests; check any new layout math with empty, zero, oversized, and negative space. Test registration in isolation from Jest's built-in setup.

Run type checking, focused tests, Docker visual checks, and `npm run test:chart-config`; inspect changed snapshots, the standalone declaration, and JSON Schema. Add a Storybook story and a guide with a live `docs/examples` example for the supported configuration; see [Local development](../development.md#documentation-examples).

Keep series-specific decisions inside plugins. Extend the contract when necessary rather than adding series-name branches to shared runtime.
