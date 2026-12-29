# Development guide

- Before writing or reviewing code, read and follow [Development conventions](.agents/development.md).

# TypeScript conventions

- Always use braces for `if`, `else if`, and `else` branches, including single statements and early returns.
- Use `interface` instead of `type` for object shape declarations where possible. Fall back to `type` only when necessary (unions, intersections, mapped types, primitives, tuples).

# Plugin architecture

- Series-specific behavior must live in the plugin, not in shared hooks or utilities. Never add a hardcoded `Set`, `switch`, or constant keyed on series type string in shared code — add a field to `SeriesPlugin` and let each plugin declare its own behavior.

# Config / type hierarchy

- `BaseDataLabels` and `BaseSeries` feed the public chart config. Any field added there is immediately visible and settable for **all** series types. Only add a field to `Base*` when it is implemented for all series. For a feature that is only supported by one (or a few) plugins, add it directly to that series' type (e.g. `FunnelSeries.dataLabels`). Move it to `Base*` later once every plugin supports it.

# Public API

- When adding or changing config fields, check several analogues and follow established types, formats, units, defaults, and validation. Reuse suitable helpers and justify deviations.
- Treat every exported type, config field, and root export as semver-stable. Add public API only for a concrete use case; follow existing naming and nesting conventions, and preserve current behavior.
- Before deprecating a config field, ensure its replacement supports every previously supported capability through explicit configuration. Defaults may differ, but users must be able to reproduce the old behavior by setting the new options explicitly. The only exception is old behavior that is a bug and is deliberately no longer supported; justify that decision and document the unsupported behavior and migration path in user-facing documentation or migration instructions.
- After changing public chart config types, run `npm run test:chart-config` and verify that both the standalone declaration and JSON Schema represent the change correctly.

# Tests

- Add a focused regression test for the changed invariant. Inspect every changed visual snapshot and keep unrelated snapshots unchanged; avoid assertions based only on incidental text or markup.
- When reviewing layout and dimension math, explicitly trace through boundary cases: zero width, width exceeding available space, and negative computed values.

# Data preparation and rendering

- Do not overwrite user-provided config or raw point fields with derived values; store resolved values separately in prepared data. Hoist and cache reusable calculations and DOM measurements outside per-point rendering loops.

# User-facing documentation

- Update TSDoc and guides when users need new information to configure or use the library, or when existing documentation becomes inaccurate. Standard expected behavior without a new setting or usage pattern does not need separate documentation. Implementation changes and routine fixes alone are not reasons to add explanations or examples.
- Structure guides around the reader's task: explain the problem and visible result, show a focused live example and minimal configuration, then describe the main options. Put advanced interactions and detailed limitations later under descriptive subheadings.
- Put short caveats and exceptions in a note next to the relevant explanation, rather than a separate subsection.
- Keep each paragraph focused on one idea. Do not compress defaults, supported types, overrides, and edge cases into a dense sequence of paragraphs; group details by the question they answer and remove repeated explanations.
- Use short lists for option choices and fenced code blocks for nested configuration. Avoid tables in guides and long inline configuration fragments that make prose hard to scan.
- Guides cover common usage. Add an example only when it helps explain a distinct user task; keep edge cases, option combinations, and regression coverage in Storybook and tests. Embed guide examples through `docs/examples` and `data-chart-example`, rather than directing users to Storybook.
- Keep examples visually polished and focused on one idea, with minimal data, series, labels, and styling. Prefer the default palette and meaningful names; add custom styling only when it demonstrates the documented feature.
