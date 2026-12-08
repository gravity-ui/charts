import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';

import ts from 'typescript';

import {SERIES_TYPE} from '../../constants/chart-types';

const sourceRoot = path.resolve(__dirname, '../../..');
const seriesNames = new Set<string>(Object.values(SERIES_TYPE));

function getRuntimeFiles(directory: string): string[] {
    return readdirSync(directory, {withFileTypes: true}).flatMap((entry) => {
        const file = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            return entry.name.startsWith('__') ? [] : getRuntimeFiles(file);
        }
        return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [file] : [];
    });
}

function getSeriesDependencies(source: string, includeTypes = false): string[] {
    const file = ts.createSourceFile('runtime.tsx', source, ts.ScriptTarget.Latest, true);
    const dependencies: string[] = [];
    const visit = (node: ts.Node) => {
        if (
            !includeTypes &&
            (ts.isTypeNode(node) ||
                ts.isInterfaceDeclaration(node) ||
                ts.isTypeAliasDeclaration(node) ||
                (ts.isImportDeclaration(node) && node.importClause?.isTypeOnly) ||
                (ts.isExportDeclaration(node) && node.isTypeOnly))
        ) {
            return;
        }
        if (ts.isStringLiteralLike(node)) {
            const value = node.text;
            const shapeDirectory = value.match(/(?:^|\/)shapes\/([^/]+)/)?.[1];
            const moduleName = value.split('/').pop();
            if (
                seriesNames.has(value) ||
                /(?:^|\/)plugins(?:\/|$)/.test(value) ||
                (shapeDirectory && seriesNames.has(shapeDirectory)) ||
                (moduleName && seriesNames.has(moduleName))
            ) {
                dependencies.push(value);
            }
        }
        if (ts.isIdentifier(node) && node.text === 'SERIES_TYPE') {
            dependencies.push(node.text);
        }
        ts.forEachChild(node, visit);
    };
    visit(file);
    return dependencies;
}

function getPluginDependencies(source: string): string[] {
    return ts
        .preProcessFile(source, true, true)
        .importedFiles.map(({fileName}) => fileName)
        .filter((fileName) => /(?:^|\/)plugins(?:\/|$)/.test(fileName));
}

function getTypeOnlyDependencies(source: string): string[] {
    const file = ts.createSourceFile('types.ts', source, ts.ScriptTarget.Latest, true);
    return file.statements.flatMap((statement) => {
        if (
            (ts.isImportDeclaration(statement) && statement.importClause?.isTypeOnly) ||
            (ts.isExportDeclaration(statement) && statement.isTypeOnly)
        ) {
            const specifier = statement.moduleSpecifier;
            if (specifier && ts.isStringLiteral(specifier)) {
                return [specifier.text];
            }
        }
        return [];
    });
}

const configAggregates = new Set([
    'core/types/chart/series.ts',
    'core/types/chart/tooltip.ts',
    'core/types/index.ts',
]);

it('keeps built-in plugins independent of other series implementations', () => {
    const plugins = path.join(sourceRoot, 'plugins');
    const violations = getRuntimeFiles(plugins).flatMap((file) => {
        const owner = path.relative(plugins, file).split(path.sep)[0];
        if (file === path.join(plugins, 'index.ts')) return [];

        const source = readFileSync(file, 'utf8');
        const typeOnly = getTypeOnlyDependencies(source);
        return ts.preProcessFile(source, true, true).importedFiles.flatMap(({fileName}) => {
            if (!fileName.startsWith('.')) return [];
            const target = path.resolve(path.dirname(file), fileName);
            const dependency = path.relative(plugins, target).split(path.sep)[0];
            if (!seriesNames.has(dependency) || dependency === owner) return [];

            // Shared features can use another plugin's public config types.
            if (path.basename(target) === 'public-types' && typeOnly.includes(fileName)) {
                return [];
            }
            return [`${path.relative(sourceRoot, file)}: ${fileName}`];
        });
    });
    expect(violations).toEqual([]);
});

it('keeps shared code and public types independent of plugin internals', () => {
    const files = ['core', 'components', 'hooks', 'types'].flatMap((directory) =>
        getRuntimeFiles(path.join(sourceRoot, directory)),
    );
    const violations = files.flatMap((file) => {
        const relativePath = path.relative(sourceRoot, file);
        const source = readFileSync(file, 'utf8');
        const typeOnly = getTypeOnlyDependencies(source);
        return getPluginDependencies(source)
            .filter((dependency) => {
                if (relativePath === 'components/index.tsx' && dependency === '../plugins') {
                    return false;
                }
                if (!typeOnly.includes(dependency)) return true;

                if (relativePath === 'core/series/types.ts') {
                    return !dependency.endsWith('/prepared-series');
                }
                return (
                    !configAggregates.has(relativePath) ||
                    !/(?:\/public-types|\/plugins\/(?:bar-data-labels|stack-labels-types))$/.test(
                        dependency,
                    )
                );
            })
            .map((dependency) => `${relativePath}: ${dependency}`);
    });
    expect(violations).toEqual([]);
});

it('defines each built-in series config in its plugin', () => {
    const barrel = readFileSync(path.join(sourceRoot, 'core/types/index.ts'), 'utf8');
    const configExports = getTypeOnlyDependencies(barrel).filter((dependency) =>
        dependency.endsWith('/public-types'),
    );
    const expected = [...seriesNames].map((type) => `../../plugins/${type}/public-types`);

    expect(configExports.sort()).toEqual(expected.sort());
});

it('uses type-only imports to aggregate the built-in prepared series', () => {
    const source = readFileSync(path.join(sourceRoot, 'core/series/types.ts'), 'utf8');
    const typeOnlyImports = getTypeOnlyDependencies(source).filter((dependency) =>
        dependency.endsWith('/prepared-series'),
    );
    const expected = [...seriesNames].map((type) => `../../plugins/${type}/prepared-series`).sort();

    expect(typeOnlyImports.sort()).toEqual(expected);
    expect(getPluginDependencies(source).sort()).toEqual(expected);
});

it.each([
    "import type {LineInteractionItem} from '../../../plugins/line/interaction-types';",
    "export type {ChartSankeyLinkPoint} from '../../../plugins/sankey/interaction-types';",
    "type Item = {point: import('../../../plugins/line/interaction-types').LineInteractionItem};",
    "import {linePlugin} from '../../../plugins/line';",
    "const plugin = require('../../../plugins/line');",
])('detects plugin internals, including type-only dependencies: %s', (source) => {
    expect(getPluginDependencies(source)).toHaveLength(1);
});

it('keeps interaction contracts generic, including type-only dependencies', () => {
    const source = readFileSync(path.join(sourceRoot, 'core/types/chart/interaction.ts'), 'utf8');
    expect(getSeriesDependencies(source, true)).toEqual([]);
    expect(getSeriesDependencies("type Item = {series: {type: 'bar-y'}};", true)).toEqual([
        'bar-y',
    ]);
    expect(getSeriesDependencies("import type {BarYSeriesData} from './bar-y';", true)).toEqual([
        './bar-y',
    ]);
});

it('keeps all shared runtime independent of built-in series implementations', () => {
    const files = ['core', 'components', 'hooks', 'types'].flatMap((directory) =>
        getRuntimeFiles(path.join(sourceRoot, directory)),
    );
    const violations = files.flatMap((file) => {
        const relativePath = path.relative(sourceRoot, file);
        // The catalog declares public identifiers; the component entry point registers built-ins.
        if (relativePath === 'core/constants/chart-types.ts') return [];
        return getSeriesDependencies(readFileSync(file, 'utf8'))
            .filter(
                (dependency) =>
                    !(relativePath === 'components/index.tsx' && dependency === '../plugins') &&
                    // The public barrel re-exports chart configuration types.
                    !(relativePath === 'core/types/index.ts' && dependency.startsWith('./chart/')),
            )
            .map((dependency) => `${relativePath}: ${dependency}`);
    });
    expect(violations).toEqual([]);
});

it.each([
    "switch (series.type) { case 'line': break; }",
    "const types = new Set(['radar', 'bar-y']);",
    "const renderers = {'line': render};",
    'const types = [SERIES_TYPE.Line];',
    "import {linePlugin} from '../../../plugins/line';",
    "const renderer = require('~core/shapes/line/renderer');",
])('detects a series dependency: %s', (source) => {
    expect(getSeriesDependencies(source).length).toBeGreaterThan(0);
});

it('allows type-only dependencies at runtime and reusable shape primitives', () => {
    expect(
        getSeriesDependencies(`
            import type {LineSeries} from '../../../plugins/line/public-types';
            export type {LineSeries} from '../../../plugins/line/public-types';
            import {getRectPath} from '~core/shapes/utils';
            type SeriesName = 'line' | 'radar';
        `),
    ).toEqual([]);
});
