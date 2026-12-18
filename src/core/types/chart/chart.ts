import type {ChartInteractionItem, ChartLegacyClickData} from './interaction';
import type {ChartTooltipRendererArgs} from './tooltip';
import type {ChartZoom} from './zoom';

export interface ChartMargin {
    top: number;
    right: number;
    bottom: number;
    left: number;
}

/** Chart-wide defaults for number formatting. */
export interface ChartNumberFormat {
    /**
     * BCP 47 language tag (e.g. `'en'`, `'ru'`) of the numbers in this chart: axis labels, data labels,
     * tooltip and legend values. Localized unit postfixes, such as those of `FORMAT_UNITS_BYTES`,
     * are resolved in the same language.
     *
     * The `lang` of the number format that applies to a value takes precedence.
     * It applies to numbers only: dates are not affected, and the built-in texts of the chart
     * follow the language of the uikit `Provider` or `LangProvider`.
     * @default 'ru'
     */
    lang?: string;
}

/**
 * Chart-wide formatting defaults, by value kind.
 * An option set in the format that applies to a value overrides them.
 */
export interface ChartFormats {
    /** Number formatting defaults. */
    number?: ChartNumberFormat;
}

export interface ChartOptions<TItem extends ChartInteractionItem = ChartInteractionItem> {
    margin?: Partial<ChartMargin>;
    events?: {
        /**
         * Controls when click handlers run; their arguments are the same in both modes.
         * - `'tooltip'`: Deliver clicks only when the legacy tooltip selection finds a point.
         * - `'plot'`: Deliver every click inside the main plot, independently of tooltip eligibility.
         * @default 'tooltip'
         */
        clickMode?: 'tooltip' | 'plot';
        /**
         * Called according to clickMode, preserving the legacy arguments.
         * In plot mode, legacy point and series are undefined when no tooltip-eligible point is selected.
         * The chart supplies all modern fields; check their presence when consuming events forwarded by legacy wrappers.
         * @param legacyEvent Deprecated second argument; use data.event for the native event.
         */
        click?: (data: ChartLegacyClickData<TItem>, legacyEvent: PointerEvent) => void;
        pointermove?: (data: ChartTooltipRendererArgs | undefined, event: PointerEvent) => void;
    };
    /**
     * Chart-wide formatting defaults.
     * An option set in the format that applies to a value overrides them.
     */
    formats?: ChartFormats;
    /**
     * Configuration options for chart zooming functionality.
     */
    zoom?: ChartZoom;
}
