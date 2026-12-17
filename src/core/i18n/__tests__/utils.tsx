import React from 'react';

import {LangProvider} from '@gravity-ui/uikit';
import {renderToString} from 'react-dom/server';

import {i18n} from '../errors';
import type {ErrorsTranslate} from '../errors';

/**
 * Returns the translate function of validation messages that a chart gets in `lang`, with
 * `fallbackLang` (`'en'` by default).
 */
export function getErrorsTranslate(lang: string, fallbackLang?: string): ErrorsTranslate {
    let translate: ErrorsTranslate | undefined;
    function CaptureTranslate() {
        translate = i18n.useTranslation().t;
        return null;
    }

    renderToString(
        <LangProvider lang={lang} fallbackLang={fallbackLang}>
            <CaptureTranslate />
        </LangProvider>,
    );

    if (!translate) {
        throw new Error('The translate function was not captured');
    }
    return translate;
}
