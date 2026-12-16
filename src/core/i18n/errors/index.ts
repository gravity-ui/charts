import {addComponentKeysets} from '@gravity-ui/uikit/i18n';

import type {ComponentKeyset} from '../../i18n';

import en from './en.json';
import ru from './ru.json';

type Key =
    | 'label_invalid-axis-grid-dash-style'
    | 'label_invalid-axis-padding-type'
    | 'label_invalid-axis-padding-size'
    | 'label_inconsistent-area-stack-interpolation'
    | 'label_inconsistent-stack-grouping'
    | 'label_inconsistent-stack-labels-options'
    | 'label_invalid-area-range-bounds'
    | 'label_no-data'
    | 'label_unknown-plugin'
    | 'label_unknown-error'
    | 'label_invalid-axis-category-data-point'
    | 'label_invalid-axis-datetime-data-point'
    | 'label_invalid-axis-linear-data-point'
    | 'label_invalid-axis-logarithmic-data-point'
    | 'label_invalid-pie-data-value'
    | 'label_invalid-percent-stacking-value'
    | 'label_invalid-series-type'
    | 'label_invalid-series-property'
    | 'label_invalid-treemap-redundant-value'
    | 'label_invalid-treemap-missing-value'
    | 'label_invalid-y-axis-index'
    | 'label_invalid-axis-plot-band-option'
    | 'label_axis-plot-band-options-not-equal'
    | 'label_invalid-tooltip-totals-aggregation-type'
    | 'label_invalid-tooltip-totals-aggregation-type-str'
    | 'label_invalid-axis-type'
    | 'label_invalid-axis-labels-html-type'
    | 'label_invalid-axis-labels-html-not-supported-axis-type'
    | 'label_duplicate-axis-categories'
    | 'label_invalid-axis-categories'
    | 'label_inconsistent-y-axis-configuration'
    | 'label_stacking-area-connect-null-mode'
    | 'label_invalid-series-color';

// Validation runs outside React, so messages use this plain translate function: they follow the
// global language set with `configure()` from `@gravity-ui/uikit`, not `Provider`/`LangProvider`.
export const i18n: ComponentKeyset<'ChartsErrors', Key> = addComponentKeysets(
    {en, ru},
    'ChartsErrors',
);
