import {addComponentKeysets} from '@gravity-ui/uikit/i18n';

import type {ComponentKeyset} from '~core/i18n';

import en from './en.json';
import ru from './ru.json';

type Key = 'label_totals-sum' | 'label_more';

export const i18n: ComponentKeyset<'ChartsTooltip', Key> = addComponentKeysets(
    {en, ru},
    'ChartsTooltip',
);
