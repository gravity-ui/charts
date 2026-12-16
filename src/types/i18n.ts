import type {i18n as LegendI18n} from '../components/Legend/i18n';
import type {i18n as TooltipI18n} from '../components/Tooltip/i18n';

/**
 * Built-in chart texts, by keyset name and key.
 *
 * Pass it to `addLanguageKeysets` from `@gravity-ui/uikit/i18n` to register every text of a keyset
 * for a language. See the [localization guide](https://gravity-ui.github.io/charts/pages/guides/localization.html).
 */
export type Keysets = typeof LegendI18n.keysetData & typeof TooltipI18n.keysetData;

/**
 * Built-in chart texts where every keyset and key is optional.
 *
 * Pass it to `addLanguageKeysets` from `@gravity-ui/uikit/i18n` to register some texts for a language:
 * missing keys fall back to the fallback language. See the [localization guide](https://gravity-ui.github.io/charts/pages/guides/localization.html).
 */
export type PartialKeysets = {[Name in keyof Keysets]?: Partial<Keysets[Name]>};
