/** @jest-environment jsdom */ // eslint-disable-line jsdoc/check-tag-names

import {select} from 'd3-selection';

import {createOpacityGroups} from '../hover-opacity';

test('resolves once per key and skips unchanged opacity', () => {
    const groups = createOpacityGroups({enabled: true});
    const point = {};
    const label = jest.fn();
    const marker = jest.fn();
    const other = jest.fn();
    const resolve = jest.fn((key: unknown) => (key === point ? 0 : null));
    groups.register(point, label);
    groups.register(point, marker);
    groups.register({}, other);
    groups.update(resolve);
    expect(resolve).toHaveBeenCalledTimes(2);
    expect(label).toHaveBeenCalledWith(0);
    expect(marker).toHaveBeenCalledWith(0);
    expect(other).not.toHaveBeenCalled();

    groups.update(resolve);
    expect(label).toHaveBeenCalledTimes(1);
    expect(marker).toHaveBeenCalledTimes(1);
});

test('clearing SVG labels keeps the opacity of mounted markers', () => {
    const groups = createOpacityGroups({enabled: true});
    const plot = select(document.createElementNS('http://www.w3.org/2000/svg', 'g'));
    const series = {id: 'series'};
    const label = plot.append('text').datum({series});
    const marker = plot.append('g').datum({series});
    const removeMarker = groups.registerSvg(marker, (d) => d.series.id);
    groups.registerLabels(label);
    groups.update(() => 0);
    expect(label.attr('opacity')).toBe('0');

    groups.clearLabels();
    const replacement = plot.append('text').datum({series});
    groups.registerLabels(replacement);
    expect(replacement.attr('opacity')).toBe('0');
    groups.update(() => 0.3);
    expect(marker.attr('opacity')).toBe('0.3');
    expect(label.attr('opacity')).toBeNull();

    removeMarker();
    groups.clearLabels();
    const resolve = jest.fn(() => 0);
    groups.update(resolve);
    expect(resolve).not.toHaveBeenCalled();
});
