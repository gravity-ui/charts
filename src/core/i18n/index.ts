import type {addComponentKeysets} from '@gravity-ui/uikit/i18n';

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
