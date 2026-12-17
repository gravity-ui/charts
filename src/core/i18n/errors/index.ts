import {addKeysets} from '..';
import {ChartError, isCustomError} from '../../../libs';

import en from './en.json';
import ru from './ru.json';

export const i18n = addKeysets('ChartsErrors', {en, ru});

/** Translates validation messages: `t` of `i18n.useTranslation()`, or `i18n` itself. */
export type ErrorsTranslate = ReturnType<(typeof i18n)['useTranslation']>['t'];

/** Key of a validation message in the `ChartsErrors` keyset. */
export type ErrorKey = Parameters<typeof i18n>[0];

const PARAM_REGEXP = /{{(.*?)}}/g;

/**
 * Replaces the `{{name}}` placeholders of `text` that have a value in `params`, as `@gravity-ui/i18n`
 * does: any other placeholder is left as is.
 */
function replaceParams(text: string, params?: Record<string, unknown>) {
    if (!params) {
        return text;
    }

    return text.replace(PARAM_REGEXP, (placeholder, name: string) =>
        name && Object.prototype.hasOwnProperty.call(params, name)
            ? String(params[name])
            : placeholder,
    );
}

/**
 * Creates a validation error with a message of the `ChartsErrors` keyset. The message is the English
 * text with the parameters substituted, independent of any language setting; the key and the
 * parameters let the chart translate it into its own language with `translateChartError`.
 */
export function chartDataError(
    code: ChartError['code'],
    key: ErrorKey,
    params?: Record<string, unknown>,
): ChartError {
    return new ChartError({
        code,
        message: replaceParams(en[key], params),
        messageKey: key,
        messageParams: params,
    });
}

/**
 * Translates the message of an error created by `chartDataError` with `t`, keeping its code, key
 * and parameters. When neither the language of `t` nor its fallback language has the message, the
 * original English message is kept. Any other error is returned unchanged.
 */
export function translateChartError(error: unknown, t: ErrorsTranslate): unknown {
    if (!isCustomError(error) || error.messageKey === undefined) {
        return error;
    }

    const {code, messageKey, messageParams} = error;
    // Only `chartDataError` sets a message key, so it is a key of this keyset.
    const translated = t(messageKey as ErrorKey, messageParams);

    return new ChartError({
        code,
        // `t` returns the key itself when no language has the text.
        message: translated === messageKey ? error.message : translated,
        messageKey,
        messageParams,
        // Keeps the stack of the validator that threw the error.
        originalError: error,
    });
}
