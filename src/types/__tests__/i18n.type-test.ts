import {addLanguageKeysets} from '@gravity-ui/uikit/i18n';

import type {Keysets, PartialKeysets} from '../i18n';

import type legendEn from '../../components/Legend/i18n/en.json';
import type tooltipEn from '../../components/Tooltip/i18n/en.json';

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

// The keyset annotation catches a listed key missing from the JSON, not a JSON key left out of
// the list: compare both ways.
export function checkKeysetKeys() {
    const legend: IsEqual<keyof typeof legendEn, keyof Keysets['ChartsLegend']> = true;
    const tooltip: IsEqual<keyof typeof tooltipEn, keyof Keysets['ChartsTooltip']> = true;
    return [legend, tooltip];
}
