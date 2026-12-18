import type {BaseTextStyle, ValueFormat} from '~core/types/chart/base';
import type {MeaningfulAny} from '~core/types/misc';

import type {AreaSeriesData} from './area/public-types';
import type {BarXSeriesData} from './bar-x/public-types';
import type {BarYSeriesData} from './bar-y/public-types';

export interface PointStackLabelsOptions {
    /**
     * Inherits the series setting. Set `false` on all participating points to hide a total.
     * A point with `false` still contributes to the total of an enabled series.
     * Set `true` to include this point when stack labels are disabled for its series.
     */
    enabled?: boolean;
}

export interface StackLabelsAggregationArgs<T = MeaningfulAny> {
    /**
     * Original participating points from visible series in the same stack, value axis and category or X.
     * Includes points on both sides of area gaps and real points isolated between nulls; excludes synthetic area points.
     */
    points: (BarXSeriesData<T> | BarYSeriesData<T> | AreaSeriesData<T>)[];
}

/**
 * Raw totals of visible stacked series. Participants in one stack and value axis must
 * resolve to identical mode, aggregation, style, format, padding and allowOverlap settings or validation fails.
 */
export interface StackLabelsOptions<T = MeaningfulAny> {
    /**
     * Include the visible series in stack totals. Series-level values override plugin options.
     * @default false
     */
    enabled?: boolean;
    /**
     * Control how points are grouped for each stack total.
     * - `'perSign'`: Calculate separate totals for positive and negative values.
     * - `'allSigns'`: Calculate one total from all participating values in the stack at each category or X.
     * @default 'perSign'
     */
    mode?: 'perSign' | 'allSigns';
    /**
     * Calculate the label value from the points grouped by `mode`.
     * Return a finite number. NaN and infinite results hide the label.
     * In `perSign` mode, a group of zero axis values has no separate label if its total is zero
     * and a participating series contributes a negative value to the same stack at that position.
     * Area totals include isolated real points. `allSigns` can anchor the label to a visible marker at a gap.
     * - `'sum'`: Sum raw values (`x` for bar-y, `y` for bar-x and area).
     * @default 'sum'
     */
    aggregation?: 'sum' | ((args: StackLabelsAggregationArgs<T>) => number);
    /** Format the aggregated value, including for percent stacks. Custom formatters receive `{value}`. */
    format?: ValueFormat;
    /** Text styles, merged with plugin defaults. */
    style?: Partial<BaseTextStyle>;
    /**
     * Distance from the stack boundary in pixels. Labels are kept inside the plot.
     * @default 5
     */
    padding?: number;
    /**
     * Allow totals to overlap other totals and labels from other series types.
     * @default false
     */
    allowOverlap?: boolean;
}
