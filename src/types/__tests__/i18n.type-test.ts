import {addLanguageKeysets} from '@gravity-ui/uikit/i18n';

import type {Keysets, PartialKeysets} from '../i18n';

import type legendEn from '~core/i18n/legend/en.json';
import type tooltipEn from '~core/i18n/tooltip/en.json';

type IsEqual<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

// Never called: the checks are type-level only, so nothing is registered at runtime.
export function checkPartialKeysets() {
    addLanguageKeysets<PartialKeysets>('es', {ChartsLegend: {label_legend: 'Leyenda'}});
    addLanguageKeysets<PartialKeysets>('es', {
        // @ts-expect-error A keyset has only its own keys.
        ChartsLegend: {label_unknown: 'Desconocido'},
    });
    addLanguageKeysets<PartialKeysets>('es', {
        // @ts-expect-error Validation messages are not a public keyset.
        ChartsErrors: {'label_no-data': 'Sin datos'},
    });
}

// The public keysets have exactly the keys of their English texts.
export function checkKeysetKeys() {
    const legend: IsEqual<keyof typeof legendEn, keyof Keysets['ChartsLegend']> = true;
    const tooltip: IsEqual<keyof typeof tooltipEn, keyof Keysets['ChartsTooltip']> = true;
    return [legend, tooltip];
}
