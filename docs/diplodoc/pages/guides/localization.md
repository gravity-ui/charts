# Localization

A chart has a few built-in texts: the accessible names of the legend and its page buttons, the label of the tooltip totals row, and the tooltip row that counts hovered items that do not fit. They ship in English and Russian.

The chart takes the language of these texts from `@gravity-ui/uikit`, the same way uikit components do. You can switch the language, add your own language, or change the built-in texts.

{% note info %}

Number formatting does not follow this language. Decimal and thousands separators and localized postfixes use `lang` of the number value format, which defaults to `'ru'`. See [Value formatting](./value-formatting.md).

{% endnote %}

## Choose the language

Set `lang` on the uikit `Provider` or `LangProvider` that wraps the chart:

```tsx
import {Provider} from '@gravity-ui/uikit';
import {Chart} from '@gravity-ui/charts';

<Provider theme="light" lang="ru">
  <Chart data={data} />
</Provider>;
```

When no provider sets `lang` or `fallbackLang`, the chart uses the language set with `configure()`. Charts on the page re-render when it changes.

```ts
import {configure} from '@gravity-ui/uikit';

configure({lang: 'ru'});
```

{% note info %}

Error messages for invalid chart data always use the `configure()` language. `Provider` and `LangProvider` do not change them.

{% endnote %}

A text that is missing in the chosen language is taken from the fallback language, `'en'` by default. Set it where you set the language: with `configure({fallbackLang})`, or with `fallbackLang` on the provider that sets `lang`.

{% note info %}

A provider that sets `lang` or `fallbackLang` takes both values from its own props, then from a parent provider, otherwise `'en'`, never from `configure()`. So `fallbackLang` on a provider also fixes the chart language: when you use `configure()`, set the fallback language there too.

{% endnote %}

## Add a language

Register the texts of a new language with `addLanguageKeysets` from `@gravity-ui/uikit/i18n`. Type the call with `PartialKeysets` from `@gravity-ui/charts` to check the keyset names and keys:

```ts
import {addLanguageKeysets} from '@gravity-ui/uikit/i18n';
import type {PartialKeysets} from '@gravity-ui/charts';

addLanguageKeysets<PartialKeysets>('es', {
  ChartsLegend: {
    label_legend: 'Leyenda',
    'label_previous-page': 'Página anterior de la leyenda',
    'label_next-page': 'Página siguiente de la leyenda',
  },
  ChartsTooltip: {
    'label_totals-sum': 'Suma',
    label_more: '{{count}} más',
  },
});
```

Then set `lang="es"` on a provider, or call `configure({lang: 'es'})`. Keys you leave out are shown in the fallback language.

### Built-in texts

These are the keysets and keys, with their English texts:

```ts
{
  ChartsLegend: {
    // Accessible name of the legend
    label_legend: 'Legend',
    // Buttons of a paginated legend
    'label_previous-page': 'Previous legend page',
    'label_next-page': 'Next legend page',
  },
  ChartsTooltip: {
    // Totals row with the built-in `sum` aggregation
    'label_totals-sum': 'Sum',
    // Row shown when hovered items do not fit; `{{count}}` is the number of hidden items
    label_more: '{{count}} more',
  },
}
```

## Change built-in texts

To change English or Russian texts, register a keyset for that language again. Type the call with `Pick<Keysets, ...>`, so that every key of the keyset is required:

```ts
import {addLanguageKeysets} from '@gravity-ui/uikit/i18n';
import type {Keysets} from '@gravity-ui/charts';

addLanguageKeysets<Pick<Keysets, 'ChartsLegend'>>('en', {
  ChartsLegend: {
    label_legend: 'Chart legend',
    'label_previous-page': 'Previous page',
    'label_next-page': 'Next page',
  },
});
```

{% note info %}

The call replaces the whole keyset for that language, so list every key, not only the changed ones. Register it after `@gravity-ui/charts` is loaded: the library registers its own texts when it loads, and the latest registration wins.

{% endnote %}

## Migrate from the `lang` prop

The `lang` prop of `Chart` is deprecated and will be removed in the next major version. Wrap the chart in `LangProvider` instead:

```tsx
import {LangProvider} from '@gravity-ui/uikit';

// Before
<Chart data={data} lang="ru" />;

// After
<LangProvider lang="ru">
  <Chart data={data} />
</LangProvider>;
```

To change the language of every chart and uikit component, set `lang` on your app's `Provider` instead.

The prop also changed the language of error messages for invalid chart data. `LangProvider` and `Provider` do not: set that language with `configure({lang})`.
