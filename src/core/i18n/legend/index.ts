import {addComponentKeysets} from '@gravity-ui/uikit/i18n';

import type {ComponentKeyset} from '~core/i18n';

import en from './en.json';
import ru from './ru.json';

type Key = 'label_legend' | 'label_previous-page' | 'label_next-page';

export const i18n: ComponentKeyset<'ChartsLegend', Key> = addComponentKeysets(
    {en, ru},
    'ChartsLegend',
);
