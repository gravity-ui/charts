import React from 'react';

import {Portal} from '@gravity-ui/uikit';

import type {HtmlLabel} from '~core/shapes/types';

import type {ShapeDataWithHtmlItems} from '../../types';
import {block} from '../../utils';

const b = block('chart');

type Props = {
    htmlLayout: HTMLElement | null;
    preparedData: ShapeDataWithHtmlItems | ShapeDataWithHtmlItems[];
};

export const HtmlLayer = (props: Props) => {
    const {htmlLayout, preparedData} = props;

    const items = React.useMemo<HtmlLabel[]>(() => {
        if (Array.isArray(preparedData)) {
            return preparedData.reduce<HtmlLabel[]>((result, d) => {
                result.push(...d.htmlElements);
                return result;
            }, []);
        } else {
            return preparedData.htmlElements;
        }
    }, [preparedData]);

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
                        ref={item.elementRef}
                        dangerouslySetInnerHTML={{__html: item.content}}
                        style={style}
                    />
                );
            })}
        </Portal>
    );
};
