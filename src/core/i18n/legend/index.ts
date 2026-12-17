import {addKeysets} from '..';

import en from './en.json';
import ru from './ru.json';

export const i18n = addKeysets('ChartsLegend', {en, ru});

/** Translates legend labels: `t` of `i18n.useTranslation()`, or `i18n` itself. */
export type LegendTranslate = ReturnType<(typeof i18n)['useTranslation']>['t'];
