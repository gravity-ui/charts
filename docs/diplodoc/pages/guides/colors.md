# Colors

## Palette and series colors

Set `data.colors` to choose the chart palette. Series without an explicit color use the palette. Set `series.data[].color` to a CSS color string, such as `'#4da2f1'`, `'rgb(77, 162, 241)'`, or `'blue'`, to override a series color.

## Point colors

Set a point's `color` to override its color. For line, area, and area range series, this changes markers and tooltip symbols, leaving the line and fill colors unchanged.

For line, area, and area range series, set `marker.color` on the series to give its markers a common fill. The first available color in the list wins.

- The point's `marker.color`.
- The point's `color`.
- The series' `marker.color`, with `series.options[type].marker.color` as its default.
- The line gradient sampled at the marker position.
- The series' `color`.

For line and area series, the tooltip symbol uses the point's `marker.color` or `color`, then the sampled line gradient, then the series color. The series' `marker.color` applies only to markers on the chart.

A radar marker uses the point's `color` first, then the series' `marker.color` or its default from `series.options.radar.marker.color`. If none is set, the marker uses the series color.

Set `series.options[type].states.hover.marker.color` to override the hovered marker and its halo for line, area, area range, radar, and scatter series.

## Gradients

[Line](series-types/line.md), [area](series-types/area.md), and [area range](series-types/area-range.md) support gradients in `color`. Area and area range also support them in `fillColor`. Only linear gradients are supported.

A gradient contains at least two color stops with offsets in non-decreasing order from `0` to `1`. Stop colors support hex, rgb/rgba, hsl/hsla, and named color formats.

```javascript
color: {
  type: 'linear-gradient',
  angle: 90,
  stops: [
    {offset: 0, color: '#000000'},
    {offset: 1, color: '#f0f0f0'},
  ],
}
```

The optional `angle` follows the CSS convention:

- `0` — bottom to top
- `90` — left to right
- `180` — top to bottom (default)
- `270` — right to left

The following example renders a left-to-right gradient line. Select part of the X axis to zoom:

<div data-chart-example="series-types/line"></div>

See [LinearGradient](../api/Series/Visual/interfaces/LinearGradient.md) and [GradientStop](../api/Series/Visual/interfaces/GradientStop.md) for the complete configuration.

### Zoom and range slider

The gradient uses the full series bounds before zoom or range-slider filtering. Colors at retained points stay the same after zoom, reset, and range-slider changes. The range-slider preview uses the same colors. Resizing recalculates the full-series gradient for the new dimensions; oblique gradients can change color when the aspect ratio changes.

This applies to category, linear, datetime, and logarithmic axes, including reversed axes. Neighboring points retained for clipping use the same gradient. Null gaps do not restart it.

Category axes can remove categories after filtering or hiding series. If this changes the relative distances between retained categories, a single linear gradient cannot preserve the entire line or fill color field. Markers and tooltip symbols retain their sampled full-series colors in this case.

## Legend colors

A discrete legend uses a solid symbol. For a gradient, it takes the color at offset `0.5`. The series guides describe whether the symbol uses the line or fill color. A [continuous legend](legend.md#continuous-legend) has its own color scale.
