interface RangeSliderBounds {
    max: number;
    min: number;
}

/** Null selects the full range explicitly. An unset state can initialize from a preset. */
export type RangeSliderState = RangeSliderBounds | null;
