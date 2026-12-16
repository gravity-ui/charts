import type {ErrorsTranslate} from '~core/i18n/errors';

import {validateOpacity} from './opacity';

const barOpacityOptions = {allowNull: true};

export function validateBarOpacity(
    opacity: number | null | undefined,
    key: string,
    t: ErrorsTranslate,
) {
    validateOpacity(opacity, key, t, barOpacityOptions);
}
