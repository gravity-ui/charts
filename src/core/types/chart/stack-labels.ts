export interface PointStackLabelsOptions {
    /**
     * Inherits the series setting. Set `false` on all participating points to hide a total.
     * A point with `false` still contributes to the total of an enabled series.
     * Set `true` to include this point when stack labels are disabled for its series.
     */
    enabled?: boolean;
}
