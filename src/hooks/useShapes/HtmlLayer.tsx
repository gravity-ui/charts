import React from 'react';

import {Portal} from '@gravity-ui/uikit';

import {createHoverUpdater} from '~core/shapes/hover-opacity';
import type {HtmlLabel} from '~core/shapes/types';

import type {ShapeDataWithHtmlItems} from '../../types';
import {block} from '../../utils';

import type {SubscribeToHover} from './layer-hover';

const b = block('chart');

interface Props {
    subscribeToHover?: SubscribeToHover;
    htmlLayout: HTMLElement | null;
    preparedData: ShapeDataWithHtmlItems | ShapeDataWithHtmlItems[];
}

export const HtmlLayer = (props: Props) => {
    const {htmlLayout, preparedData, subscribeToHover} = props;

    const items = React.useMemo<HtmlLabel[]>(
        () =>
            Array.isArray(preparedData)
                ? preparedData.flatMap((d) => d.htmlElements)
                : preparedData.htmlElements,
        [preparedData],
    );

    const refs = React.useMemo(
        () =>
            subscribeToHover &&
            items.map((item) =>
                item.hoverKey === undefined ? undefined : React.createRef<HTMLDivElement>(),
            ),
        [items, subscribeToHover],
    );

    React.useLayoutEffect(() => {
        if (!htmlLayout || !refs || !subscribeToHover) {
            return undefined;
        }
        const update = createHoverUpdater<{element: HTMLDivElement; normalOpacity: string}>(
            (add) => {
                items.forEach(({hoverKey}, index) => {
                    const element = refs[index]?.current;
                    if (hoverKey !== undefined && element) {
                        add(hoverKey, {element, normalOpacity: element.style.opacity});
                    }
                });
            },
            ({element, normalOpacity}, opacity) => {
                element.inert = opacity === 0;
                element.style.opacity = opacity === null ? normalOpacity : String(opacity);
            },
        );
        return subscribeToHover(update);
    }, [htmlLayout, refs, items, subscribeToHover]);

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
                        ref={refs?.[index]}
                        dangerouslySetInnerHTML={{__html: item.content}}
                        style={style}
                    />
                );
            })}
        </Portal>
    );
};
