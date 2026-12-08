import { describe, expect, it, vi } from 'vitest';

vi.mock('$app/env/private', () => ({}));

const { normalizeConfig } = await import('./server/config');
const { groupIntoSections } = await import('./sections');
const { getWidgetDataUrl } = await import('./types');
const { monotonePath } = await import('./components/charts/path');

describe('normalizeConfig', () => {
	it('fills in defaults for an empty file', () => {
		const config = normalizeConfig({});
		expect(config.plugins).toEqual({});
		expect(config.widgets).toEqual([]);
		expect(config.config).toMatchObject({
			historyLength: 120,
			refreshCron: '*/5 * * * *',
			showClock: true
		});
	});

	it('keeps user settings but ignores empty keys', () => {
		const config = normalizeConfig({
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			config: { historyLength: 50, refreshCron: null } as any,
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			widgets: [null, { type: 'link', title: 'A' }] as any
		});
		expect(config.config.historyLength).toBe(50);
		expect(config.config.refreshCron).toBe('*/5 * * * *');
		expect(config.widgets).toEqual([{ type: 'link', title: 'A' }]);
	});
});

describe('groupIntoSections', () => {
	it('starts a new section at every title widget', () => {
		const sections = groupIntoSections([
			{ type: 'link', title: 'Loose' },
			{ type: 'title', title: 'Apps' },
			{ type: 'link', title: 'Jellyfin' },
			{ type: 'title', title: 'Empty' }
		]);
		expect(sections).toEqual([
			{ widgets: [{ type: 'link', title: 'Loose' }] },
			{ title: 'Apps', widgets: [{ type: 'link', title: 'Jellyfin' }] },
			{ title: 'Empty', widgets: [] }
		]);
	});
});

describe('getWidgetDataUrl', () => {
	it('maps datapoint dots to path segments and encodes filters', () => {
		expect(getWidgetDataUrl('system', 'cpu.load')).toBe('/api/plugins/system/cpu/load');
		expect(getWidgetDataUrl('system', 'disk', { volume: '/mnt/a b' })).toBe(
			'/api/plugins/system/disk?volume=%2Fmnt%2Fa+b'
		);
	});
});

describe('monotonePath', () => {
	it('never overshoots the range of the data', () => {
		const points = [0, 100, 100, 0, 50].map((y, i) => ({ x: i * 10, y }));
		const controlYs = [...monotonePath(points).matchAll(/[ C](-?[\d.]+),(-?[\d.]+)/g)].map((m) =>
			Number(m[2])
		);
		expect(Math.min(...controlYs)).toBeGreaterThanOrEqual(0);
		expect(Math.max(...controlYs)).toBeLessThanOrEqual(100);
	});
});
