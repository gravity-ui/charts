const {createJsWithTsPreset} = require('ts-jest');
const esModules = [
    '@gravity-ui/date-utils',
    'd3',
    'd3-array',
    'internmap',
    'delaunator',
    'robust-predicates',
    // ES modules loaded by the CommonJS entry point of html-react-parser.
    'domhandler',
    'domelementtype',
    // ESM-only dependency of the uikit ColorPicker, loaded by the uikit root entry point
    'colors-named',
].join('|');

module.exports = {
    ...createJsWithTsPreset(),
    transform: {
        '^.+\\.tsx?$': ['ts-jest', {useESM: true, tsconfig: 'tsconfig.jest.json'}],
        '^.+\\.js$': ['babel-jest', {presets: ['@babel/preset-env']}],
    },
    // Any node_modules, including docs/node_modules: docs tests load its typescript, which
    // takes minutes to transform.
    transformIgnorePatterns: [`/node_modules/(?!${esModules})`],
    modulePathIgnorePatterns: ['<rootDir>/\\.tmp/', '<rootDir>/playwright/\\.cache(-docker)?/'],
    testMatch: ['**/*.test.[jt]s?(x)'],
    testPathIgnorePatterns: ['.visual.'],
    moduleNameMapper: {
        '^(\\.{1,2}/.*)\\.js$': '$1',
        '^@gravity-ui/charts/core$': '<rootDir>/src/core/public.ts',
        '^@gravity-ui/charts-boxplot$': '<rootDir>/packages/charts-boxplot/src/index.ts',
        '^@gravity-ui/charts$': '<rootDir>/src/index.ts',
        '\\.(css|scss)$': '<rootDir>/src/__mocks__/styleMock.js',
        '^~core/(.*)$': '<rootDir>/src/core/$1',
    },
    setupFiles: ['<rootDir>/src/setup-jsdom.ts', '<rootDir>/src/setup-plugins.ts'],
};
