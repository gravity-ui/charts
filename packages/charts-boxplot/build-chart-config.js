const path = require('node:path');

const {
    generateChartConfigArtifacts,
    writeChartConfigArtifacts,
} = require('../../scripts/build-chart-config');

function generateArtifacts() {
    return generateChartConfigArtifacts({
        entryFile: path.resolve(__dirname, 'chart-config.ts'),
        tsconfigFile: path.resolve(__dirname, 'tsconfig.chart-config.json'),
        packageJson: require('./package.json'),
    });
}

module.exports = {generateArtifacts};

if (require.main === module) {
    writeChartConfigArtifacts(generateArtifacts(), {
        declarationPath: path.resolve(__dirname, 'dist/config/chart-config.d.ts'),
        schemaPath: path.resolve(__dirname, 'dist/config/chart-config.schema.json'),
    });
}
