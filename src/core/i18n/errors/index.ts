import {addKeysets} from '..';

import en from './en.json';
import ru from './ru.json';

export const i18n = addKeysets('ChartsErrors', {en, ru});

/** Translates validation messages: `t` of `i18n.useTranslation()`, or `i18n` itself. */
export type ErrorsTranslate = ReturnType<(typeof i18n)['useTranslation']>['t'];
