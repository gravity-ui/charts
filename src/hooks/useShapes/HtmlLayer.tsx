import React from 'react';

import {Portal} from '@gravity-ui/uikit';

import type {OpacityGroups} from '~core/shapes/hover-opacity';
import type {HtmlLabel} from '~core/shapes/types';

import type {ShapeDataWithHtmlItems} from '../../types';
import {block} from '../../utils';

const b = block('chart');

interface Props {
    opacityGroups?: OpacityGroups | null;
    htmlLayout: HTMLElement | null;
    preparedData: ShapeDataWithHtmlItems | ShapeDataWithHtmlItems[];
}

function getOpacityRef(item: HtmlLabel, groups: OpacityGroups) {
    const {opacityKey} = item;
    if (opacityKey === undefined) {
        return undefined;
    }

    let unregister: (() => void) | undefined;
    return (element: HTMLDivElement | null) => {
        unregister?.();
        unregister = undefined;
        if (element) {
            const normalOpacity = String(item.style?.opacity ?? '');
            unregister = groups.register(opacityKey, (opacity) => {
                element.inert = opacity === 0;
                element.style.opacity = opacity === null ? normalOpacity : String(opacity);
            });
        }
    };
}

export const HtmlLayer = (props: Props) => {
    const {htmlLayout, preparedData, opacityGroups} = props;

    const items = React.useMemo<HtmlLabel[]>(
        () =>
            Array.isArray(preparedData)
                ? preparedData.flatMap((d) => d.htmlElements)
                : preparedData.htmlElements,
        [preparedData],
    );

    const opacityRefs = React.useMemo(
        () => opacityGroups && items.map((item) => getOpacityRef(item, opacityGroups)),
        [items, opacityGroups],
    );

    if (!htmlLayout) {
        return null;
    }

    return (
        <Portal container={htmlLayout}>
            {items.map((item, index) => {
                const scope = item.scope ?? 'plot';
                const style: React.CSSProperties = {
                    ...item.style,
                    color: item.style?.color ?? item.style?.fontColor,
                    position: 'absolute',
                    left: item.x,
                    top: item.y,
                };

                return (
                    <div
                        className={b('html-layer-item', {plot: scope === 'plot'})}
                        key={index}
                        ref={opacityRefs?.[index]}
                        dangerouslySetInnerHTML={{__html: item.content}}
                        style={style}
                    />
                );
            })}
        </Portal>
    );
};
