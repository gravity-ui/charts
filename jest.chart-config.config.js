const baseConfig = require('./jest.config');

module.exports = {
    ...baseConfig,
    setupFiles: [],
    testMatch: [
        '<rootDir>/scripts/**/*.artifact-test.js',
        '<rootDir>/packages/*/__tests__/**/*.artifact-test.js',
    ],
    testPathIgnorePatterns: ['/node_modules/'],
};
