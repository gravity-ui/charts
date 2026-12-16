import {addComponentKeysets} from '@gravity-ui/uikit/i18n';

type UikitKeyset<Name extends string, Key extends string> = ReturnType<
    typeof addComponentKeysets<Record<Key, string>, Name>
>;

/**
 * Keyset registered in the shared `@gravity-ui/uikit` dictionary: a plain translate function with
 * `useTranslation` and the `keysetData` type of the keyset.
 *
 * It is an interface because declaration files print an interface by name: with TypeScript 5.9
 * the inferred return type of `addComponentKeysets` is expanded into them with an unbound `T`
 * and an unimported `KeyData`, which breaks consumers that check library types.
 */
export interface ComponentKeyset<Name extends string, Key extends string> {
    (...args: Parameters<UikitKeyset<Name, Key>>): string;
    useTranslation: UikitKeyset<Name, Key>['useTranslation'];
    keysetData: UikitKeyset<Name, Key>['keysetData'];
}

/**
 * Registers the `en` and `ru` texts of a keyset. The keys come from `en`; `ru` must have every key.
 */
export function addKeysets<Name extends string, Keys extends Record<string, string>>(
    name: Name,
    data: {en: Keys; ru: Record<keyof Keys, string>},
): ComponentKeyset<Name, Extract<keyof Keys, string>> {
    return addComponentKeysets(data, name);
}
