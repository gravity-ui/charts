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
    ['core/types/index.ts', '../../plugins'],
    ['core/types/chart/series.ts', '../../../plugins'],
    ['core/types/chart/tooltip.ts', '../../../plugins'],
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

it.each(publicTypeAggregates)('aggregates built-in public types in %s', (file, pluginPath) => {
    const source = readFileSync(path.join(sourceRoot, file), 'utf8');
    const configImports = getPluginDependencies(source)
        .map(({fileName}) => fileName)
        .filter((name) => name.endsWith('/public-types'));
    const expected = [...seriesNames].map((type) => `${pluginPath}/${type}/public-types`);

    expect(configImports.sort()).toEqual(expected.sort());
});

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

    // ChartSeriesOptions exposes these options by key. Only the API docs export their names.
    expect(typesOutsidePackage.map(([name]) => name).sort()).toEqual([
        'AreaRangeSeriesOptions',
        'AreaSeriesOptions',
        'BarXSeriesOptions',
        'BarYSeriesOptions',
        'FunnelSeriesOptions',
        'HeatmapSeriesOptions',
        'LineSeriesOptions',
        'PieSeriesOptions',
        'RadarSeriesOptions',
        'ScatterSeriesOptions',
        'TreemapSeriesOptions',
        'WaterfallSeriesOptions',
        'XRangeSeriesOptions',
    ]);
    expect(
        typesOutsidePackage
            .filter(([name, symbol]) => docsExports.get(name) !== symbol)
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

it('keeps the migrated tooltip runtime independent of built-in series implementations', () => {
    const files = [
        ...getRuntimeFiles(path.join(sourceRoot, 'components/Tooltip')),
        ...getRuntimeFiles(path.join(sourceRoot, 'core/tooltip')),
        ...getRuntimeFiles(path.join(sourceRoot, 'hooks/useTooltip')),
        path.join(sourceRoot, 'core/utils/tooltip.ts'),
        path.join(sourceRoot, 'core/utils/tooltip-helpers.ts'),
        path.join(sourceRoot, 'components/ChartInner/utils/tooltip.ts'),
    ];
    const violations = files.flatMap((file) =>
        getSeriesDependencies(readFileSync(file, 'utf8')).map(
            (dependency) => `${path.relative(sourceRoot, file)}: ${dependency}`,
        ),
    );
    expect(violations).toEqual([]);
});

it('keeps defaults, grouping and clipping independent of built-in series implementations', () => {
    const files = [
        'core/constants/defaults/series-options.ts',
        'core/series/prepare-options.ts',
        'core/series/layers.ts',
        'core/series/prepareSeries.ts',
        'core/shapes/utils.ts',
        'hooks/useShapes/index.tsx',
        'hooks/useRangeSlider/index.ts',
        'components/ChartInner/useChartInnerProps.ts',
    ];
    const violations = files.flatMap((file) =>
        getSeriesDependencies(readFileSync(path.join(sourceRoot, file), 'utf8')).map(
            (dependency) => `${file}: ${dependency}`,
        ),
    );
    expect(violations).toEqual([]);
});

it('keeps chart interaction coordination independent of built-in series implementations', () => {
    const files = [
        'core/utils/chart-interaction.ts',
        'core/utils/nearest-point.ts',
        'core/utils/svg-hit-test.ts',
        'core/utils/get-closest-data.ts',
        'core/types/chart/interaction.ts',
        'components/ChartInner/index.tsx',
        'components/ChartInner/useChartInnerHandlers.ts',
        'hooks/useShapes/SeriesShapes.tsx',
        'hooks/useShapes/MarkerLayer.tsx',
    ];
    const violations = files.flatMap((file) =>
        getSeriesDependencies(readFileSync(path.join(sourceRoot, file), 'utf8')).map(
            (dependency) => `${file}: ${dependency}`,
        ),
    );
    expect(violations).toEqual([]);
});

it('keeps axis-domain coordination and stacking primitives independent of built-in series', () => {
    const files = [
        'core/utils/common.ts',
        'core/series/axis-domain.ts',
        'core/series/stacked-domain.ts',
        'core/series/axis-contract.ts',
        'core/series/axis-policies.ts',
        'core/utils/series-type-guards.ts',
        'core/scales/x-scale.ts',
        'core/scales/y-scale.ts',
        'core/scales/utils.ts',
        'core/scales/axis-padding.ts',
        'core/axes/x-axis.ts',
        'core/axes/y-axis.ts',
        'core/utils/axis/x-axis.ts',
        'components/AxisY/utils.ts',
        'core/zoom/zoom.ts',
        'core/zoom/filter-data.ts',
        'core/utils/series/sorting.ts',
    ];
    const violations = files.flatMap((file) =>
        getSeriesDependencies(readFileSync(path.join(sourceRoot, file), 'utf8')).map(
            (dependency) => `${file}: ${dependency}`,
        ),
    );
    expect(violations).toEqual([]);
});

it.each([
    "switch (series.type) { case 'line': break; }",
    "const types = new Set(['radar', 'bar-y']);",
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
