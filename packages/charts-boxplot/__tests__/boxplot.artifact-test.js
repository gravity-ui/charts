const {
    createSchemaValidator,
    getExternalDeclarationReferences,
} = require('../../../scripts/build-chart-config');
const {generateArtifacts} = require('../build-chart-config');

it('ships standalone declarations and validates mixed boxplot and line configurations', () => {
    const {schema, declaration} = generateArtifacts();
    expect(getExternalDeclarationReferences('chart-config.d.ts', declaration)).toEqual([]);
    const validate = createSchemaValidator().compile(schema);
    const point = {
        x: 'A',
        label: 'Sample',
        low: 1,
        q1: 2,
        median: 3,
        q3: 4,
        high: 5,
        outliers: [9, 9],
    };
    const config = {
        xAxis: {type: 'category', categories: ['A']},
        series: {
            data: [
                {
                    type: 'boxplot',
                    name: 'Latency',
                    data: [point],
                    borderRadius: 0,
                    dataLabels: {enabled: true},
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
    for (const boxplot of [
        {groupPadding: 1.1},
        {barPadding: -0.5},
        {barMaxWidth: 0},
        {borderRadius: -1},
        {whiskers: {capWidth: '12pt'}},
        {whiskers: {capWidth: -1}},
        {outliers: {marker: {radius: 0}}},
    ]) {
        expect(validate({...config, series: {...config.series, options: {boxplot}}})).toBe(false);
    }
    for (const changes of [
        {x: 0.1},
        {x: -1},
        {label: false},
        {median: undefined},
        {outliers: [null]},
    ]) {
        expect(
            validate({
                ...config,
                series: {data: [{...config.series.data[0], data: [{...point, ...changes}]}]},
            }),
        ).toBe(false);
    }
});
