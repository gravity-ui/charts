/**
 * @jest-environment jsdom
 */
import React from 'react';

import {LangProvider, Provider} from '@gravity-ui/uikit';
import {addLanguageKeysets} from '@gravity-ui/uikit/i18n';
import {screen, waitFor} from '@testing-library/react';

import type {ChartData, PartialKeysets} from '../../types';
import {Chart} from '../index';

import {renderChart} from './utils';

addLanguageKeysets<PartialKeysets>('es', {ChartsLegend: {label_legend: 'Leyenda'}});

const data: ChartData = {
    series: {
        data: [
            {
                type: 'line',
                name: 'Test Series',
                data: [
                    {x: 0, y: 1},
                    {x: 1, y: 2},
                ],
            },
        ],
    },
    legend: {enabled: true},
};

const noData: ChartData = {series: {data: []}};

function RuProvider({children}: {children: React.ReactNode}) {
    return (
        <Provider theme="light" lang="ru">
            {children}
        </Provider>
    );
}

function ChartInLang({lang}: {lang: string}) {
    return (
        <LangProvider lang={lang}>
            <Chart data={data} />
        </LangProvider>
    );
}

describe('Chart language', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    test('labels the legend in English by default', async () => {
        renderChart(<Chart data={data} />);

        expect(await screen.findByRole('group', {name: 'Legend'})).toBeDefined();
    });

    test('labels the legend in the language of the uikit Provider', async () => {
        renderChart(<Chart data={data} />, {wrapper: RuProvider});

        expect(await screen.findByRole('group', {name: 'Легенда'})).toBeDefined();
    });

    test('labels the legend with a language added by the application', async () => {
        renderChart(<ChartInLang lang="es" />);

        expect(await screen.findByRole('group', {name: 'Leyenda'})).toBeDefined();
    });

    test('relabels the legend of a mounted chart when the language changes', async () => {
        const {rerender} = renderChart(<ChartInLang lang="en" />);
        expect(await screen.findByRole('group', {name: 'Legend'})).toBeDefined();

        rerender(<ChartInLang lang="es" />);

        expect(await screen.findByRole('group', {name: 'Leyenda'})).toBeDefined();
        expect(screen.queryByRole('group', {name: 'Legend'})).toBeNull();
    });

    test('applies the deprecated lang prop to its own chart only', async () => {
        renderChart(
            <React.Fragment>
                <Chart data={data} lang="ru" />
                <Chart data={data} />
            </React.Fragment>,
        );

        await waitFor(() =>
            expect(screen.getAllByRole('group')).toEqual([
                screen.getByRole('group', {name: 'Легенда'}),
                screen.getByRole('group', {name: 'Legend'}),
            ]),
        );
    });

    describe('error messages', () => {
        beforeEach(() => {
            // React reports the error thrown during render.
            jest.spyOn(console, 'error').mockImplementation(() => {});
        });

        afterEach(() => {
            jest.restoreAllMocks();
        });

        test('are in English by default', () => {
            expect(() => renderChart(<Chart data={noData} />)).toThrow('No data');
        });

        test('follow the language of the uikit Provider', () => {
            expect(() => renderChart(<Chart data={noData} />, {wrapper: RuProvider})).toThrow(
                'Нет данных',
            );
        });

        test('follow the deprecated lang prop', () => {
            expect(() => renderChart(<Chart data={noData} lang="ru" />)).toThrow('Нет данных');
        });

        test('are in English when neither the language nor the fallback language has them', () => {
            expect(() =>
                renderChart(
                    <LangProvider lang="fr" fallbackLang="pt">
                        <Chart data={noData} />
                    </LangProvider>,
                ),
            ).toThrow('No data');
        });
    });
});
