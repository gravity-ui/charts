import React from 'react';

import debounce from 'es-toolkit/compat/debounce';
import isEqual from 'es-toolkit/compat/isEqual';

import type {SeriesRegistry} from '~core/series/seriesRegistry';
import {isAxisRelatedSeries} from '~core/utils/series-type-guards';
import type {UnknownSeries} from '~core/utils/series-type-guards';

import type {PreparedZoom} from '../../../hooks/types';

interface ZoomSeries extends UnknownSeries {
    yAxis?: number;
}

/** Check plots represented by the caller's visible series, including their empty selections. */
export function hasAtLeastOneSeriesDataPerPlot(
    seriesData: readonly ZoomSeries[],
    yAxes: readonly {plotIndex?: number}[],
    registry: SeriesRegistry,
) {
    if (yAxes.length === 0) return false;
    const hasDataMap = new Map<number, boolean>();
    for (const series of seriesData) {
        if (!isAxisRelatedSeries(series, registry)) continue;
        const plotIndex = yAxes[series.yAxis ?? 0]?.plotIndex ?? 0;
        const hasData = Array.isArray(series.data) && series.data.length > 0;
        hasDataMap.set(plotIndex, hasDataMap.get(plotIndex) || hasData);
    }

    return hasDataMap.size > 0 && [...hasDataMap.values()].every((hasData) => hasData);
}

export function useAsyncState<T>(
    value: T,
    prepare: () => Promise<T>,
    enabled = true,
    onError?: (error: unknown) => void,
) {
    const [result, setResult] = React.useState<{value: T; prepare?: typeof prepare}>({value});
    const onErrorRef = React.useRef(onError);
    onErrorRef.current = onError;
    React.useEffect(() => {
        let cancelled = false;
        // Keep errors bound to the generation that started this work.
        const handleError = onErrorRef.current;
        if (enabled) {
            prepare().then(
                (nextValue) => {
                    if (!cancelled) {
                        setResult((current) => ({
                            value: isEqual(current.value, nextValue) ? current.value : nextValue,
                            prepare,
                        }));
                    }
                },
                (error: unknown) => {
                    if (!cancelled) {
                        if (handleError) {
                            handleError(error);
                        } else {
                            throw error;
                        }
                    }
                },
            );
        }
        return () => {
            cancelled = true;
        };
    }, [prepare, enabled]);

    return {value: result.value, isReady: enabled && result.prepare === prepare};
}

export function getResetZoomButtonStyle(
    args: {
        boundsHeight: number;
        boundsOffsetLeft: number;
        boundsOffsetTop: number;
        boundsWidth: number;
        node: HTMLElement | null;
        titleHeight?: number;
    } & PreparedZoom['resetButton'],
) {
    const {
        align,
        boundsHeight,
        boundsOffsetLeft,
        boundsOffsetTop,
        boundsWidth,
        node,
        offset,
        relativeTo,
        titleHeight,
    } = args;
    const style: React.CSSProperties = {
        position: 'absolute',
        transform: `translate(${offset.x}px, ${offset.y}px)`,
    };

    switch (relativeTo) {
        case 'chart-box': {
            switch (align) {
                case 'bottom-left': {
                    style.bottom = 0;
                    style.left = 0;
                    break;
                }
                case 'bottom-right': {
                    style.bottom = 0;
                    style.right = 0;
                    break;
                }
                case 'top-left': {
                    style.top = 0;
                    style.left = 0;
                    break;
                }
                case 'top-right': {
                    style.top = 0;
                    style.right = 0;
                    break;
                }
            }
            break;
        }

        case 'plot-box': {
            switch (align) {
                case 'bottom-left': {
                    style.left = boundsOffsetLeft;
                    style.top = boundsHeight - (node?.clientHeight || 0) + (titleHeight || 0);
                    break;
                }
                case 'bottom-right': {
                    style.left = boundsWidth + boundsOffsetLeft - (node?.clientWidth || 0);
                    style.top = boundsHeight - (node?.clientHeight || 0) + (titleHeight || 0);
                    break;
                }
                case 'top-left': {
                    style.left = boundsOffsetLeft;
                    style.top = boundsOffsetTop;
                    break;
                }
                case 'top-right': {
                    style.left = boundsWidth + boundsOffsetLeft - (node?.clientWidth || 0);
                    style.top = boundsOffsetTop;
                    break;
                }
            }
            break;
        }
    }

    return style;
}

export function useDebouncedValue<T>(props: {value: T; delay?: number}) {
    const {value: propsValue, delay = 0} = props;
    const [value, setValue] = React.useState<T>(propsValue);

    React.useEffect(() => {
        const debouncedSetValue = debounce(setValue, delay);
        debouncedSetValue(propsValue);

        return () => {
            debouncedSetValue.cancel();
        };
    }, [propsValue, delay]);

    return value;
}
