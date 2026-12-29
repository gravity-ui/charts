import type React from 'react';

import type {ComponentKeyset} from '../i18n';
import type {TooltipRowDef} from '../series/plugin';

export interface LocalizedTooltipRows<Chunk> {
    Rows: (props: {
        chunk: Chunk;
        children: (rows: ReadonlyArray<TooltipRowDef<Chunk>>) => React.ReactElement;
    }) => React.ReactElement;
}

/** Bind a plugin's row builder to the language and fallback of the enclosing UIKit provider. */
export function localizedTooltipRows<Chunk, Key extends string>(
    keyset: ComponentKeyset<string, Key>,
    buildRows: (chunk: Chunk, t: (key: Key) => string) => ReadonlyArray<TooltipRowDef<Chunk>>,
): LocalizedTooltipRows<Chunk> {
    return {
        Rows({chunk, children}) {
            const {t} = keyset.useTranslation();
            return children(buildRows(chunk, t));
        },
    };
}
