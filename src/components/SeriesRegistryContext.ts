import React from 'react';

import type {SeriesRegistry} from '~core/series/seriesRegistry';

export const SeriesRegistryContext = React.createContext<SeriesRegistry>(new Map());
