import React from 'react';

import {createSeriesRegistry} from '~core/series/seriesRegistry';

export const SeriesRegistryContext = React.createContext(createSeriesRegistry());
