import {addKeysets} from '..';

import en from './en.json';
import ru from './ru.json';

export const i18n = addKeysets('ChartsTooltip', {en, ru});

/** Translates tooltip labels: `t` of `i18n.useTranslation()`, or `i18n` itself. */
export type TooltipTranslate = ReturnType<(typeof i18n)['useTranslation']>['t'];
