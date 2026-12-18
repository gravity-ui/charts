/** Chart-wide defaults for number formatting. */
export interface ChartNumberFormat {
    /**
     * BCP 47 language tag (e.g. `'en'`, `'ru'`) of the numbers in this chart.
     * The `lang` of the number format that applies to a value takes precedence.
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
