# Adding a series plugin

Series plugins in this repository live in `src/plugins/<type>/`.

## 1. Define behavior and types

Compare existing plugins and document each capability as **Supported**, **Limited**, or **Unsupported**, including relevant subfeatures:

- Coordinates: axis types, categories and sorting, bounds, reversed axes, multiple Y axes, split plots, and mixed series.
- Viewport: X/Y/XY zoom, reset, range-slider previews, and missing-value modes.
- Appearance: series/point colors, gradients, continuous scales, legend, SVG/HTML labels, markers, and hover/inactive states.
- Interaction: tooltip headers/rows/formatters, sorting/totals, events, crosshair, annotations, and overlays.

Match established config names, units, defaults, and precedence. Keep specialized fields out of `Base*`.

- `public-types.ts` defines the series config, point data, chart-level series options, and public tooltip chunk.
- `prepared-series.ts` defines the prepared series.
- `types.ts` defines geometry and prepared tooltip payloads.

## 2. Prepare data and geometry

Implement [SeriesPlugin](https://github.com/gravity-ui/charts/blob/main/src/core/series/plugin.ts): `prepareSeries`, `prepareShapeData`, and `renderShapes`. Add validation and optional capabilities as needed. Keep series-specific geometry in `plugins/<type>/` alongside its renderer and tooltip lookup.

Keep raw config, points, and callback payloads intact. Store derived values separately, hoist reusable calculations and measurements, and clean up subscriptions. Register derived point copies with `withSourcePoint`; use `getSourcePoint` for nested interaction payloads.

### Axes

Set `axes: true` for scalar X/Y coordinates; omit it for a series without Cartesian axes. An object enables both axes with optional per-axis policies.

Use one `getData` adapter for custom coordinates or domains. This interval plugin exposes X endpoints while retaining scalar Y:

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

Return original coordinates in `values` and geometry extents, stack sums, or cumulative values in `domainValues`. An omitted domain uses the coordinates; omitted coordinates use scalar extraction. Empty arrays exclude contributions. Core supplies the plugin's ordered series for the current axis and selects visibility, including the all-hidden fallback.

Declare baselines, band reserves, grid, and padding defaults through [SeriesAxis](https://github.com/gravity-ui/charts/blob/main/src/core/series/axis-contract.ts). Use optional `getFixedDomain` for bounds imposed by configuration and `getTicks` for exceptional ticks. Core combines requests, builds scales, and handles label collisions.

Implement `measureBounds` when a series needs space for geometry such as markers or outside labels. It receives visible prepared series and preliminary scales. Return pixel distances from each projected anchor to the edges of its geometry. Core combines the measurements and expands free domain boundaries.

Mark geometry that can use a placement fallback, such as outside labels, as `optional`. If the fit uses too much space, core retries with required measurements only. If those still exceed the available space, core scales down their combined padding.

`expandableAxes` identifies the X and Y boundaries that can move. A missing `min` or `max` means that end is fixed. Each edge's `autoPadding` flag indicates whether the axis requests automatic padding there. A plugin can use that flag to measure markers only when automatic padding is enabled.

### Zoom and preprocessing

Omit `zoom.filterData` for scalar point filtering. Otherwise return `{data, shapeData?}`: selected samples and optional original anchors needed to draw crossing geometry.

Use `seriesGroup` when point selection depends on other series of the same type. It includes the current series and its peers before viewport filtering, with their current legend visibility flags.

Reuse `filterPoints` for coordinate readers, interval predicates, path mode, and filtering by dimension. Supply `isDefined` for path gaps and remove connected missing points before filtering. Stacked plugins filter their category dimension.

Filtering and axis data share `viewport`: axis types, categories, and selected ranges. An absent range is unfiltered; `excluded` marks a plot outside the active brush. Derive domains from visible geometry, accounting for retained anchors outside the viewport. `plugins/path-domain.ts` clips straight curve segments from the renderer's factory; smooth curves retain sample-based domains through `getDomainPoints`. Core reuses Y contributions for layout and rendering.

{% note info %}

Line additionally checks the rendered path when an XY selection contains no samples, including segments entering adjacent rectangle edges. Area and area-range retain neighbors and full-axis crossings; they do not perform this complete geometry check. Area-range Y filtering tests each sample's interval, so a band crossing only between samples may be rejected.

{% endnote %}

Keep sorting and missing-value handling in the plugin and consistent with rendering. Area sorts X after category normalization.

## 3. Render layers and labels

Default grouping puts a plugin's series in one layer. Optional `getLayerKey({series, seriesKey})` selects a layer per occurrence; equal keys share a layer, and returning `seriesKey` creates an independent layer. Keys must be stable and chart-unique; collisions across plugin types throw `ChartError`.

Core retains member order, orders layers by first occurrence, prepares them in reverse order for label reservations, and renders forward. Preserve shared stack/group geometry when partitioning layers.

Render geometry into `plot` and SVG labels into `labelsPlot`. Labels sit above shapes and markers. Optional `getClipPath` selects `'bounds'` (default), `'horizontal'`, or `false`.

Use `renderDataLabels` to render prepared SVG labels. It applies the hanging baseline automatically and keeps labels from intercepting pointer events or being selected. Compute label `y` for that baseline, as `preparePointDataLabels` does.

{% note info %}

Clipping applies to shapes and SVG labels. Marker, annotation, and HTML-label layers are separate. Line previews use bounds clipping.

{% endnote %}

Keep main geometry synchronous. Register delayed DOM work with `registerCompletion` during rendering so `reflow()` waits for it. Check `signal` before inserting delayed nodes and return cleanup when needed.

## 4. Add interaction lookup

Implement `interaction.prepareNearestData` for unfiltered `{position, item}` candidates and `interaction.getTargetElements` for painted SVG elements. Include permanent markers, exclude labels/hover decorations/connectors, and preserve item identity across multiple SVG parts. Use `getClosestItem` when a composite selection needs conversion.

Define the adapters in the plugin's `interaction.ts` and their payload types in `interaction-types.ts`. The chart API uses the generic `ChartInteractionItem` contract.

Return prepared shapes as `renderData` from `prepareShapeData`. Use an array when each entry owns its labels and markers, or a group with a `shapes` array when the layer shares them. Core passes the shapes for each plugin as read-only data to `tooltip.prepareData` and `interaction.prepareNearestData`. Omit `tooltip` for a series that only needs chart interaction.

Return either `{chunks}` with selected rows or `{xLookupPoints}` for shared X-column selection from `tooltip.prepareData`. Mark at most one own chunk `closest`. When `measureDistance` is true, that chunk and every lookup point must report pixel distance to the drawn geometry; hits report zero. Core chooses the nearest active chunk, preferring the upper layer on ties, and strips distance from public callbacks. X lookups compete in the nearest column before the Y rule applies.

Measure strokes, interpolation, rounded corners, and marker contours using shared geometry/symbol helpers. Cache reusable geometry per prepared item. Skip distance work when `measureDistance` is false unless needed for the plugin's own selection. Active selection and hover highlighting are independent.

## 5. Define tooltip content

- Return raw values from `tooltip.getValue` for sorting/totals. Preserve missing values and resolve category indices with `getTooltipAxisValue`. The default reads scalar `value` or Y; totals sum numeric values.
- Supply default `rows` as an array or per-chunk function. Explicit `tooltip.rows` replaces them. Keep row values and custom-formatter context separate from sorting values; use `source: 'color'` for swatches and format values once.
- Omit `header` for headerless series. Otherwise provide `header.getValue`, with `axis` for category/date formatting. Reuse the X/Y/scalar tooltip helpers.

In mixed tooltips the highest header priority wins; ties keep the first chunk. Existing X, horizontal-series, and radar headers use priorities 0, 1, and 2. Set `requiresFormat` for headers that need an explicit `headerFormat`.

{% note info %}

A missing header value can be replaced by a custom formatter. An omitted header or unresolved category suppresses it. Explicit `headerFormat` overrides automatic formatting and reaches custom renderers with the original chunks.

{% endnote %}

## 6. Register and integrate

Register the plugin in [plugins/index.ts](https://github.com/gravity-ui/charts/blob/main/src/plugins/index.ts). If the series has default options, define them in its `defaults.ts` and assign them to `optionsDefaults` on the plugin. Chart preparation merges `series.options[type]` over these defaults, including nested fields.

Update the type declarations for the new series.

- Add the config and point types to `ChartSeries` and `ChartSeriesData` in `src/core/types/chart/series.ts`. If the series defines chart-level options, add them to `ChartSeriesOptions`.
- Add the tooltip chunk to `TooltipDataChunk` and re-export it from `src/core/types/chart/tooltip.ts`.
- Add the prepared series to `PreparedSeries` in `src/core/series/types.ts`.
- Re-export the series and point types, along with their public supporting types, from `src/core/types/index.ts`. Export chart-level options from the series entry point in `docs/src/Series/<Type>/index.ts` so TypeDoc can link to their fields.

Put series-specific styles in the plugin's `styles.scss` and import it from the plugin's `index.ts`.

Trace shared axes, scales, layers, zoom, and tooltip consumers. Extend the plugin contract when necessary; keep series-name branches and implementation imports out of shared runtime code.

## 7. Verify behavior

Test declared capabilities and affected existing plugins, including mixed charts, visibility/data updates, resize, zoom, and slider previews. Check empty data, zero-sized plots, oversized requests, and negative computed space where relevant.

Run `npm run typecheck`, focused unit tests, Docker visual tests, and `npm run test:chart-config`. Inspect changed snapshots, the standalone declaration, and JSON Schema; preserve unrelated baselines. Test registration separately from Jest's global built-in setup.

## 8. Document usage

Add a Storybook story, a series guide with a runnable `docs/examples` example, API-doc exports, and navigation/registry entries. Explain common configuration and supported limitations; keep edge-case combinations in stories and tests.
