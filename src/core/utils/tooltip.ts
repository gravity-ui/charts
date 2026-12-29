import type {ChartSeries, ChartTooltip, ChartXAxis, ChartYAxis} from '../../types';
import type {ChartDataWithPlugins, ChartPlugin} from '../series/external';
import {createSeriesRegistry} from '../series/seriesRegistry';
import {prepareTooltipHeaderFormat} from '../tooltip/header';

interface HeaderOptions {
    yAxes?: ChartYAxis[];
    xAxis?: ChartXAxis;
    dateTimeLabelFormats?: ChartTooltip['dateTimeLabelFormats'];
}

export function getDefaultTooltipHeaderFormat<const P extends readonly ChartPlugin[] = readonly []>(
    args: HeaderOptions &
        (
            | {seriesData: ChartSeries[]; plugins?: never}
            | {seriesData: ChartDataWithPlugins<NoInfer<P>>['series']['data']; plugins: P}
        ),
) {
    const registry = createSeriesRegistry(args.plugins);
    return prepareTooltipHeaderFormat({
        ...args,
        registry,
        seriesData: args.seriesData as ChartSeries[],
    })();
}
