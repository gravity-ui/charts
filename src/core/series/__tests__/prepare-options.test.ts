import {getSeriesPlugin, builtInSeriesRegistry as registry} from '~core/series/seriesRegistry';

import {getPreparedOptions} from '../prepare-options';

it('merges shared user options independently and preserves plugin defaults', () => {
    const common = {states: {hover: {enabled: false}}};

    const options = getPreparedOptions({line: common, 'bar-x': common}, registry);

    expect(options['bar-x']).toMatchObject({
        groupPadding: 0.1,
        barPadding: 0.2,
        states: {hover: {enabled: false, brightness: 0.3}},
    });
    expect(options.line?.states?.hover).toEqual({enabled: false, brightness: 0.3});
    expect(options.line).not.toHaveProperty('barPadding');
    expect(common).toEqual({states: {hover: {enabled: false}}});
    if (!options['bar-x']) {
        throw new Error('Missing bar-x defaults');
    }
    options['bar-x'].barPadding = 0.8;
    expect(getPreparedOptions(undefined, registry)['bar-x']).toMatchObject({
        barPadding: 0.2,
        states: {hover: {enabled: true, brightness: 0.3}},
    });
});

it('preserves inactive defaults for each kind of series', () => {
    const options = getPreparedOptions(undefined, registry);

    expect(options.area?.states?.inactive).toEqual({enabled: false, opacity: 0.5});
    expect(options.radar?.states?.inactive).toEqual({enabled: true, opacity: 0.5});
    expect(options.funnel?.states).toEqual({hover: {enabled: true, brightness: 0.3}});
    expect(options.heatmap?.states).toEqual({hover: {enabled: true, brightness: 0.3}});
});

it('preserves the x-range width limit when overriding its padding', () => {
    const options = getPreparedOptions({'x-range': {barPadding: 0}}, registry);

    expect(options['x-range']).toMatchObject({barMaxWidth: 50, barPadding: 0, borderRadius: 0});
});

it('reads defaults from the registered plugin', () => {
    const line = getSeriesPlugin('line', registry);
    const local = new Map([
        ['line', {...line, series: {...line.series, optionsDefaults: {lineWidth: 7}}}],
    ]);
    expect(getPreparedOptions(undefined, local)).toEqual({line: {lineWidth: 7}});
});
