import {addKeysets} from '@gravity-ui/charts/core';
import type {ComponentKeyset} from '@gravity-ui/charts/core';

const en = {
    label_high: 'Max',
    label_q3: 'Q3',
    label_median: 'Median',
    label_q1: 'Q1',
    label_low: 'Min',
    label_outlier: 'Outlier',
};

const ru = {
    label_high: 'Макс.',
    label_q3: 'Q3',
    label_median: 'Медиана',
    label_q1: 'Q1',
    label_low: 'Мин.',
    label_outlier: 'Выброс',
};

export const i18n: ComponentKeyset<'ChartsBoxplot', keyof typeof en> = addKeysets('ChartsBoxplot', {
    en,
    ru,
});

/** Complete Boxplot translations for replacing a language's keyset. */
export type Keysets = typeof i18n.keysetData;

/** Boxplot translations for a new language with fallback for omitted keys. */
export type PartialKeysets = {[Name in keyof Keysets]?: Partial<Keysets[Name]>};
