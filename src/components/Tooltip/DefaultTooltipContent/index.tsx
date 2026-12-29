import React from 'react';

import {Divider} from '@gravity-ui/uikit';
import get from 'es-toolkit/compat/get';
import isEqual from 'es-toolkit/compat/isEqual';
import toPath from 'es-toolkit/compat/toPath';
import parse from 'html-react-parser';

import {i18n} from '~core/i18n/tooltip';
import type {PluginTooltipRowCell, TooltipRowDef} from '~core/series/plugin';
import {getSeriesPlugin} from '~core/series/seriesRegistry';
import {getFormattedValue, resolveValueFormatLang} from '~core/utils/format';

import {usePrevious} from '../../../hooks';
import type {
    ChartFormats,
    ChartTooltip,
    ChartXAxis,
    ChartYAxis,
    TooltipDataChunk,
    TooltipRowCellItem,
    ValueFormat,
} from '../../../types';
import {block} from '../../../utils';
import {SeriesRegistryContext} from '../../SeriesRegistryContext';

import {Row} from './Row';
import {RowWithAggregation} from './RowWithAggregation';
import {getHoveredValues, getMeasureValue, getPreparedAggregation} from './utils';
import type {HoveredValue} from './utils';

const b = block('tooltip');

// Parsed cell source paths, reused across points and renders. toPath parses them as lodash does:
// compat's get skips empty segments in some strings, such as the last one in 'data.custom.'.
// Like lodash's own path cache, it is cleared at 500 entries, so it does not grow with every
// config a long-lived page renders.
const MAX_SOURCE_PATHS = 500;
const sourcePaths = new Map<string, string[]>();

function getSourcePath(path: string) {
    let parsed = sourcePaths.get(path);
    if (!parsed) {
        if (sourcePaths.size >= MAX_SOURCE_PATHS) {
            sourcePaths.clear();
        }
        parsed = toPath(path);
        sourcePaths.set(path, parsed);
    }
    return parsed;
}

interface Props {
    hovered: TooltipDataChunk[];
    pinned?: boolean;
    rows?: ChartTooltip['rows'];
    rowRenderer?: ChartTooltip['rowRenderer'];
    totals?: ChartTooltip['totals'];
    valueFormat?: ValueFormat;
    headerFormat?: ChartTooltip['headerFormat'];
    xAxis?: ChartXAxis | null;
    yAxis?: ChartYAxis;
    yAxes?: ChartYAxis[];
    hoveredValues?: HoveredValue[];
    formats?: ChartFormats;
    qa?: string;
}

export const DefaultTooltipContent = ({
    hovered,
    pinned,
    rows,
    rowRenderer: tooltipRowRenderer,
    totals,
    valueFormat,
    headerFormat,
    xAxis,
    yAxis,
    yAxes,
    hoveredValues: preparedHoveredValues,
    formats,
    qa,
}: Props) => {
    const registry = React.useContext(SeriesRegistryContext);
    const numberFormat = formats?.number;
    const {t} = i18n.useTranslation();
    const [visibleRows, setVisibleRows] = React.useState<number | undefined>();
    const [maxContentRowsHeight, setMaxContentRowsHeight] = React.useState<number | undefined>();
    const [scrollBarWidth, setScrollBarWidth] = React.useState<number>(0);
    const contentRowsRef = React.useRef<HTMLDivElement>(null);
    const resolvedYAxes = yAxes ?? (yAxis ? [yAxis] : undefined);
    const measureValue = getMeasureValue({
        registry,
        data: hovered,
        xAxis,
        yAxes: resolvedYAxes,
        headerFormat,
        numberFormat,
    });
    const hoveredValues =
        preparedHoveredValues ?? getHoveredValues({registry, hovered, xAxis, yAxes: resolvedYAxes});
    const prevHoveredValues = usePrevious(hoveredValues);
    const visibleHovered = pinned || !visibleRows ? hovered : hovered.slice(0, visibleRows);
    const restHoveredValues = pinned || !visibleRows ? [] : hoveredValues.slice(visibleRows);

    const getTooltipRowCellValue = ({
        cell,
        tooltipDataChunk,
    }: {
        cell: TooltipRowCellItem | undefined;
        tooltipDataChunk: TooltipDataChunk;
    }) => {
        if (!cell || !tooltipDataChunk) {
            return null;
        }

        if (typeof cell.source === 'function') {
            return cell.source({item: tooltipDataChunk});
        }

        return (
            get(tooltipDataChunk, getSourcePath(cell.source)) ??
            get(tooltipDataChunk, getSourcePath('data.' + cell.source)) ??
            get(tooltipDataChunk, getSourcePath('series.' + cell.source))
        );
    };

    // A value cell's own format wins over the row format. Custom row renderers apply this rule only
    // to plugin rows; user `rows` keep the row format there.
    const getTooltipRowCellFormat = ({
        cell,
        rowValueFormat,
    }: {
        cell: Pick<TooltipRowCellItem, 'id' | 'format'>;
        rowValueFormat: ValueFormat | undefined;
    }) => {
        const cellFormat = resolveValueFormatLang(cell.format, numberFormat);
        return cell.id === 'value' ? (cellFormat ?? rowValueFormat) : cellFormat;
    };

    const formattedHeadValue = measureValue?.formattedValue;

    React.useEffect(() => {
        if (!contentRowsRef.current) {
            return;
        }

        if (isEqual(hoveredValues, prevHoveredValues)) {
            return;
        }

        const {scrollHeight, clientHeight} = contentRowsRef.current;

        if (scrollHeight <= clientHeight) {
            return;
        }

        const nextVisibleRows = Math.floor(hovered.length * (clientHeight / scrollHeight));
        setVisibleRows(Math.max(nextVisibleRows - 1, 1));
        setMaxContentRowsHeight((scrollHeight / hovered.length) * nextVisibleRows);
    }, [hovered.length, hoveredValues, prevHoveredValues]);

    React.useEffect(() => {
        if (!contentRowsRef.current) {
            return;
        }

        if (pinned) {
            const {offsetWidth, clientWidth} = contentRowsRef.current;
            setScrollBarWidth(offsetWidth - clientWidth);
        } else {
            setScrollBarWidth(0);
        }
    }, [pinned]);

    const rowsContent = (
        <React.Fragment>
            {visibleHovered.flatMap((seriesItem, chunkIndex) => {
                const {series, closest} = seriesItem;
                const seriesId = get(series, 'id');
                // TODO: improve active item display https://github.com/gravity-ui/charts/issues/208
                const active = closest && hovered.length > 1;
                // All rows from the same chunk share the same stripe state for visual grouping.
                const striped = (chunkIndex + 1) % 2 === 0;
                const rowValueFormat = resolveValueFormatLang(
                    (get(seriesItem, 'data.tooltip.valueFormat') as ValueFormat | undefined) ??
                        (get(series, 'tooltip.valueFormat') as ValueFormat | undefined) ??
                        valueFormat ??
                        (get(series, 'defaultTooltipValueFormat') as ValueFormat | undefined),
                    numberFormat,
                );

                const plugin = series?.type ? getSeriesPlugin(series.type, registry) : undefined;
                const valueFormatContext =
                    plugin?.tooltip?.getValueFormatContext?.(seriesItem) ?? {};

                const renderRow = (
                    row: TooltipRowDef | NonNullable<ChartTooltip['rows']>[number],
                    rowIndex: number,
                ) => {
                    const rowCells: ReadonlyArray<PluginTooltipRowCell<TooltipDataChunk>> =
                        row.cells ?? [];
                    const rowId = 'id' in row ? row.id : String(rowIndex);
                    const key = `${seriesId}_${chunkIndex}_${rowId}`;

                    const rowRenderer =
                        (rows ? rows[rowIndex]?.renderer : undefined) ?? tooltipRowRenderer;

                    if (typeof rowRenderer === 'function') {
                        const valueCell = rowCells.find((c) => c.id === 'value');
                        const name = getTooltipRowCellValue({
                            cell: rowCells.find((c) => c.id === 'name'),
                            tooltipDataChunk: seriesItem,
                        });
                        const value = getTooltipRowCellValue({
                            cell: valueCell,
                            tooltipDataChunk: seriesItem,
                        });
                        // The resolver yields `null` when the row has no color cell at all
                        // (e.g. waterfall); the renderer contract spells absence as `undefined`.
                        const color =
                            getTooltipRowCellValue({
                                cell: rowCells.find((c) => c.id === 'color'),
                                tooltipDataChunk: seriesItem,
                            }) ?? undefined;
                        const valueCellFormat =
                            valueCell && !rows
                                ? getTooltipRowCellFormat({cell: valueCell, rowValueFormat})
                                : rowValueFormat;
                        const result = rowRenderer({
                            id: key,
                            name,
                            color,
                            value,
                            formattedValue: valueCell?.formatValue
                                ? valueCell.formatValue({
                                      item: seriesItem,
                                      value,
                                      format: valueCellFormat,
                                  })
                                : getFormattedValue({
                                      value,
                                      format: valueCellFormat,
                                      context: valueFormatContext,
                                  }),
                            striped,
                            active,
                            className: b('content-row', {active, striped}),
                            hovered,
                            yAxes: resolvedYAxes,
                        });

                        if (typeof result === 'string') {
                            return <React.Fragment key={key}>{parse(result)}</React.Fragment>;
                        }

                        return result as React.ReactElement | null;
                    }

                    const rowCellViewItems = rowCells.map((cell) => {
                        const cellValue = getTooltipRowCellValue({
                            cell,
                            tooltipDataChunk: seriesItem,
                        });
                        if (cellValue === undefined) {
                            return null;
                        }

                        const cellFormat = getTooltipRowCellFormat({cell, rowValueFormat});
                        const cellFormattedValue = cell.formatValue
                            ? cell.formatValue({
                                  item: seriesItem,
                                  value: cellValue,
                                  format: cellFormat,
                              })
                            : getFormattedValue({
                                  value: cellValue,
                                  format: cellFormat,
                                  context: valueFormatContext,
                              });
                        return {
                            formattedValue: cellFormattedValue,
                            align: cell.align,
                            width: cell.width,
                        };
                    });

                    return (
                        <Row key={key} active={active} striped={striped} cells={rowCellViewItems} />
                    );
                };

                const tooltipRows = rows ?? plugin?.tooltip?.rows ?? [];
                if ('Rows' in tooltipRows) {
                    return (
                        <tooltipRows.Rows key={`${seriesId}_${chunkIndex}`} chunk={seriesItem}>
                            {(items) => <React.Fragment>{items.map(renderRow)}</React.Fragment>}
                        </tooltipRows.Rows>
                    );
                }
                const items =
                    typeof tooltipRows === 'function' ? tooltipRows(seriesItem) : tooltipRows;
                return items.map(renderRow);
            })}
        </React.Fragment>
    );

    return (
        <div className={b('content')} data-qa={qa}>
            {formattedHeadValue && (
                <div className={b('series-name')}>
                    {/* Wrapper isolates ellipsis styles so they don't break flex layout and row count calculation */}
                    <div
                        className={b('series-name-text')}
                        dangerouslySetInnerHTML={{__html: formattedHeadValue}}
                    />
                </div>
            )}
            <div
                className={b('content-rows', {pinned})}
                ref={contentRowsRef}
                style={pinned ? {maxHeight: maxContentRowsHeight} : undefined}
            >
                <table className={b('content-rows-table')}>
                    <tbody>{rowsContent}</tbody>
                </table>
            </div>
            {Boolean(restHoveredValues.length) && (
                <div
                    className={b('content-row', {
                        striped: (visibleHovered.length + 1) % 2 === 0,
                    })}
                >
                    {t('label_more', {count: restHoveredValues.length})}
                </div>
            )}
            {totals?.enabled && hovered.length > 1 && (
                <React.Fragment>
                    <Divider className={b('content-row-totals-divider')} />
                    <RowWithAggregation
                        aggregation={getPreparedAggregation({
                            hovered,
                            totals,
                            xAxis,
                            yAxis,
                            yAxes: resolvedYAxes,
                            valueFormat,
                            formats,
                        })}
                        label={totals.label}
                        style={{marginRight: scrollBarWidth}}
                        values={hoveredValues}
                        valueFormat={totals.valueFormat ?? valueFormat}
                        numberFormat={numberFormat}
                    />
                </React.Fragment>
            )}
        </div>
    );
};
