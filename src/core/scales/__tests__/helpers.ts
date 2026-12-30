import {prepareAxisLayoutData} from '../../series/axis-data';
import {builtInSeriesRegistry} from '../../series/seriesRegistry';

export function withAxisData<
    T extends Omit<Parameters<typeof prepareAxisLayoutData>[0], 'registry'>,
>(args: T) {
    return {...args, axisData: prepareAxisLayoutData({...args, registry: builtInSeriesRegistry})};
}
