import type {SERIES_TYPE} from '~core/constants';
import type {BaseSeries, BaseSeriesData, BaseSeriesLegend} from '~core/types/chart/base';
import type {RectLegendSymbolOptions} from '~core/types/chart/legend';
import type {MeaningfulAny} from '~core/types/misc';

export interface SankeySeriesData<T = MeaningfulAny> extends BaseSeriesData<T> {
    name: string;
    color?: string;
    links: {
        name: string;
        value: number;
    }[];
}

export interface SankeySeries<T = MeaningfulAny> extends BaseSeries {
    /** Sankey series: flows between nodes, with link widths representing values. */
    type: typeof SERIES_TYPE.Sankey;
    /** The name of the series (used in legend, tooltip etc). */
    name: string;
    data: SankeySeriesData<T>[];
    /** Individual series legend options. Has higher priority than legend options in widget data. */
    legend?: BaseSeriesLegend & {
        symbol?: RectLegendSymbolOptions;
    };
}

export interface TooltipDataChunkSankey<T = MeaningfulAny> {
    data: SankeySeriesData<T>;
    target?: SankeySeriesData<T>;
    /** Value of the selected link, including when several links share the same endpoints. */
    value?: number;
    series: SankeySeries<T>;
}
