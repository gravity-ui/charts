const {generateArtifacts} = require('../packages/charts-boxplot/build-chart-config');

const {createSchemaValidator, getExternalDeclarationReferences} = require('./build-chart-config');

it('ships the extended JSON config without runtime code or a marker visibility switch', () => {
    const {schema, declaration} = generateArtifacts();
    expect(getExternalDeclarationReferences('chart-config.d.ts', declaration)).toEqual([]);
    const validate = createSchemaValidator().compile(schema);
    const point = {x: 'A', low: 1, q1: 2, median: 3, q3: 4, high: 5, outliers: [9, 9]};
    const config = {
        xAxis: {type: 'category', categories: ['A']},
        series: {
            data: [
                {
                    type: 'boxplot',
                    name: 'Latency',
                    data: [point],
                    borderRadius: 0,
                    dataLabels: {enabled: true, statistic: 'q3'},
                },
                {type: 'line', name: 'Target', data: [{x: 0, y: 5}]},
            ],
            options: {
                boxplot: {
                    borderRadius: 2,
                    whiskers: {capWidth: '60%'},
                    outliers: {marker: {radius: 4, symbol: 'circle'}},
                },
            },
        },
    };
    expect(validate(config)).toBe(true);
    for (const invalid of [{enabled: false}, {marker: {enabled: false}}]) {
        expect(
            validate({
                ...config,
                series: {...config.series, options: {boxplot: {outliers: invalid}}},
            }),
        ).toBe(false);
    }
    for (const changes of [{median: undefined}, {mean: 1}, {outliers: [null]}]) {
        expect(
            validate({
                ...config,
                series: {data: [{...config.series.data[0], data: [{...point, ...changes}]}]},
            }),
        ).toBe(false);
    }
});
