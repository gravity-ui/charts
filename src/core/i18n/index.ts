import type {I18NFn, KeysetData} from '@gravity-ui/i18n';
import {I18N} from '@gravity-ui/i18n';
import type {addComponentKeysets} from '@gravity-ui/uikit/i18n';

import en from './keysets/en.json';
import ru from './keysets/ru.json';

/**
 * Type of a keyset module registered with `addComponentKeysets` from `@gravity-ui/uikit/i18n`.
 *
 * Keyset modules annotate their export with it instead of relying on inference: with
 * TypeScript 5.9 the inferred return type of `addComponentKeysets` is emitted into declaration
 * files with an unbound `T` and an unimported `KeyData`, which breaks consumers that check
 * library types. The annotation also keeps JSON imports out of the declarations, and it fails
 * to compile when the key union lists a key that the JSON files do not have.
 */
export type ComponentKeyset<Name extends string, Key extends string> = ReturnType<
    typeof addComponentKeysets<Record<Key, string>, Name>
>;

const i18nFactory = new I18N();

i18nFactory.registerKeysets('en', en);
i18nFactory.registerKeysets('ru', ru);
i18nFactory.setLang('en');
i18nFactory.setFallbackLang('en');

// The keyset type is inferred from the argument, so declaration files inline it instead of
// importing the JSON, which TypeScript rejects in the declarations of an ES module without
// `resolveJsonModule` or an import attribute.
function bindI18n<T extends KeysetData>(_keysets: T) {
    return i18nFactory.i18n.bind(i18nFactory) as I18NFn<T>;
}

const i18n = bindI18n(en);

export {i18nFactory, i18n};
