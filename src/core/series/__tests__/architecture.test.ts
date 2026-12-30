import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';

import ts from 'typescript';

import {getSeriesPlugin, builtInSeriesRegistry as registry} from '~core/series/seriesRegistry';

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

function getTypeOnlyImportPositions(source: string): Set<number> {
    const file = ts.createSourceFile('types.ts', source, ts.ScriptTarget.Latest, true);
    return new Set(
        file.statements.flatMap((statement) => {
            if (
                (ts.isImportDeclaration(statement) && statement.importClause?.isTypeOnly) ||
                (ts.isExportDeclaration(statement) && statement.isTypeOnly)
            ) {
                const specifier = statement.moduleSpecifier;
                if (specifier && ts.isStringLiteral(specifier)) {
                    return [specifier.getStart(file)];
                }
            }
            return [];
        }),
    );
}

function getPluginDependencies(source: string) {
    return ts
        .preProcessFile(source, true, true)
        .importedFiles.filter(({fileName}) => /(?:^|\/)plugins(?:\/|$)/.test(fileName));
}

const publicTypeAggregates = [
    ['core/types/index.ts', '../../plugins', [...seriesNames]],
    ['core/types/chart/series.ts', '../../../plugins', [...seriesNames]],
    [
        'core/types/chart/tooltip.ts',
        '../../../plugins',
        [...seriesNames].filter((type) => getSeriesPlugin(type, registry).tooltip),
    ],
] as const;

it('keeps built-in plugins independent of other series implementations', () => {
    const plugins = path.join(sourceRoot, 'plugins');
    const violations = getRuntimeFiles(plugins).flatMap((file) => {
        const owner = path.relative(plugins, file).split(path.sep)[0];
        if (file === path.join(plugins, 'index.ts')) return [];

        const source = readFileSync(file, 'utf8');
        const typeOnly = getTypeOnlyImportPositions(source);
        return ts.preProcessFile(source, true, true).importedFiles.flatMap(({fileName, pos}) => {
            if (!fileName.startsWith('.')) return [];
            const target = path.resolve(path.dirname(file), fileName);
            const dependency = path.relative(plugins, target).split(path.sep)[0];
            if (!seriesNames.has(dependency) || dependency === owner) return [];

            if (path.basename(target) === 'public-types' && typeOnly.has(pos)) return [];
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
        const typeOnly = getTypeOnlyImportPositions(source);
        return getPluginDependencies(source)
            .filter(({fileName, pos}) => {
                if (relativePath === 'components/index.tsx' && fileName === '../plugins') {
                    return false;
                }
                if (!typeOnly.has(pos)) return true;

                if (relativePath === 'core/series/types.ts') {
                    return !fileName.endsWith('/prepared-series');
                }
                return (
                    !publicTypeAggregates.some(([aggregate]) => relativePath === aggregate) ||
                    !/(?:\/public-types|\/plugins\/(?:bar-data-labels|stack-labels-types))$/.test(
                        fileName,
                    )
                );
            })
            .map(({fileName}) => `${relativePath}: ${fileName}`);
    });
    expect(violations).toEqual([]);
});

it.each(publicTypeAggregates)(
    'aggregates built-in public types in %s',
    (file, pluginPath, types) => {
        const source = readFileSync(path.join(sourceRoot, file), 'utf8');
        const configImports = getPluginDependencies(source)
            .map(({fileName}) => fileName)
            .filter((name) => name.endsWith('/public-types'));
        const expected = types.map((type) => `${pluginPath}/${type}/public-types`);

        expect(configImports.sort()).toEqual(expected.sort());
    },
);

it('exports built-in plugin types from the package or the API docs', () => {
    const root = path.dirname(sourceRoot);
    const packageEntry = path.join(sourceRoot, 'index.ts');
    const pluginEntries = [...seriesNames].map((type) =>
        path.join(sourceRoot, 'plugins', type, 'public-types.ts'),
    );
    const docsDirectory = path.join(root, 'docs/src/Series');
    const docsEntries = readdirSync(docsDirectory, {withFileTypes: true})
        .filter((entry) => entry.isDirectory())
        .map((entry) => path.join(docsDirectory, entry.name, 'index.ts'));

    const config = ts.readConfigFile(path.join(root, 'tsconfig.json'), ts.sys.readFile);
    expect(config.error).toBeUndefined();
    const {options, errors} = ts.parseJsonConfigFileContent(config.config, ts.sys, root);
    expect(errors).toEqual([]);
    const program = ts.createProgram([packageEntry, ...pluginEntries, ...docsEntries], {
        ...options,
        types: [],
    });
    const checker = program.getTypeChecker();

    function getExports(file: string): Map<string, ts.Symbol> {
        const source = program.getSourceFile(file);
        const module = source && checker.getSymbolAtLocation(source);
        if (!module) {
            throw new Error(`Cannot resolve exports from ${path.relative(root, file)}`);
        }
        return new Map(
            checker.getExportsOfModule(module).map((symbol) => [
                symbol.getName(),
                // eslint-disable-next-line no-bitwise
                symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol,
            ]),
        );
    }

    const packageExports = getExports(packageEntry);
    const docsExports = new Map(docsEntries.flatMap((file) => [...getExports(file)]));
    const typesOutsidePackage = pluginEntries
        .flatMap((file) => [...getExports(file)])
        .filter(([name, symbol]) => packageExports.get(name) !== symbol);

    const chartOptionsSymbol = packageExports.get('ChartSeriesOptions');
    if (!chartOptionsSymbol) throw new Error('ChartSeriesOptions is missing from the package');
    const chartOptions = checker.getDeclaredTypeOfSymbol(chartOptionsSymbol);
    const optionTypes = [...seriesNames].flatMap((seriesType) => {
        const property = chartOptions.getProperty(seriesType);
        if (!property) return [];
        const type = checker.getNonNullableType(checker.getTypeOfSymbol(property));
        const symbol = type.aliasSymbol ?? type.getSymbol();
        if (!symbol) throw new Error(`Options for "${seriesType}" must use a named type`);
        return [symbol];
    });

    // ChartSeriesOptions exposes these options by key. Only the API docs export their names.
    const expectedDocsTypes = new Map(optionTypes.map((symbol) => [symbol.getName(), symbol]));
    expect(typesOutsidePackage.map(([name]) => name).sort()).toEqual(
        [...expectedDocsTypes.keys()].sort(),
    );
    expect(
        typesOutsidePackage
            .filter(
                ([name, symbol]) =>
                    expectedDocsTypes.get(name) !== symbol || docsExports.get(name) !== symbol,
            )
            .map(([name]) => name),
    ).toEqual([]);
});

it('uses type-only imports to aggregate the built-in prepared series', () => {
    const source = readFileSync(path.join(sourceRoot, 'core/series/types.ts'), 'utf8');
    const typeOnly = getTypeOnlyImportPositions(source);
    const imports = getPluginDependencies(source);
    const expected = [...seriesNames].map((type) => `../../plugins/${type}/prepared-series`).sort();

    expect(imports.every(({pos}) => typeOnly.has(pos))).toBe(true);
    expect(imports.map(({fileName}) => fileName).sort()).toEqual(expected);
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
    expect(
        getSeriesDependencies(
            "import type {BarYSeriesData} from '../../../plugins/bar-y/public-types';",
            true,
        ),
    ).toEqual(['../../../plugins/bar-y/public-types']);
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

it('allows type-only imports and reusable shape primitives', () => {
    expect(
        getSeriesDependencies(`
            import type {LineSeries} from '../../../plugins/line/public-types';
            export type {LineSeries} from '../../../plugins/line/public-types';
            import {getRectPath} from '~core/shapes/utils';
            type SeriesName = 'line' | 'radar';
        `),
    ).toEqual([]);
});
