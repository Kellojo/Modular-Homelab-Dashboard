import type { RequestEvent, RequestHandler } from '@sveltejs/kit';
import { afterEach, describe, expect, it, vi } from 'vitest';

const env = vi.hoisted(() => ({ STATTY_API_KEY: undefined as string | undefined }));
vi.mock('#lib/server/secrets', () => ({ getSecret: (name: 'STATTY_API_KEY') => env[name] }));
vi.mock('#lib/server/config', () => ({
	getConfig: async () => ({ config: { historyLength: 10 } }),
	getPluginConfig: async () => ({ url: 'http://statty.local' })
}));

const monitor = (
	name: string,
	status: string,
	uptime: number | null,
	latencyMs: number | null
) => ({
	id: `id-${name}`,
	name,
	status,
	latencyMs,
	lastCheckedAt: 1,
	uptime: { day: uptime, week: uptime, month: uptime },
	days: [
		{ date: '2026-12-07', uptime: null, down: 0 },
		{ date: '2026-12-08', uptime, down: uptime === 100 ? 0 : 3 }
	]
});
const MONITORS = [
	monitor('Website', 'up', 100, 40),
	monitor('Broken', 'down', 50, null),
	monitor('Old', 'paused', null, null)
];

const requests: { url: string; auth: string | null }[] = [];
vi.stubGlobal('fetch', async (input: URL, init?: RequestInit) => {
	requests.push({ url: input.toString(), auth: new Headers(init?.headers).get('authorization') });
	return Response.json({ monitors: MONITORS });
});

async function call(load: () => Promise<{ GET: RequestHandler }>, query = '') {
	const { GET } = await load();
	const response = await GET({ url: new URL(`http://dash/x${query}`) } as RequestEvent);
	return response.json();
}

const uptime = () => import('./uptime/+server');
const status = () => import('./status/+server');
const monitors = () => import('./monitors/+server');
const daily = () => import('./uptime/daily/+server');

afterEach(() => {
	requests.length = 0;
	env.STATTY_API_KEY = undefined;
});

describe('statty plugin', () => {
	it('reads the public status page without an API key', async () => {
		const { current } = await call(uptime);
		expect(requests[0]).toEqual({
			url: 'http://statty.local/api/public/status?days=1',
			auth: null
		});
		// Paused monitors don't count towards the average.
		expect(current).toMatchObject({ value: 75, displayValue: '75.00%', classification: 'error' });
		expect(current.url).toBe('http://statty.local/status');
	});

	it('uses the REST API and links to the monitor with an API key', async () => {
		env.STATTY_API_KEY = 'sty_test';
		const { current } = await call(uptime, '?monitor=website&window=month');
		expect(requests[0].url).toBe('http://statty.local/api/v1/monitors?recent=0');
		expect(requests[0].auth).toBe('Bearer sty_test');
		expect(current).toMatchObject({ value: 100, classification: 'success' });
		expect(current.url).toBe('http://statty.local/monitors/id-Website');
	});

	it('names an unknown monitor in the error', async () => {
		const body = await call(uptime, '?monitor=nope');
		expect(body.error).toMatch(/No Statty monitor named "nope"/);
	});

	it('summarizes the overall status and lists problems first', async () => {
		expect((await call(status)).current.displayValue).toBe('Broken is down');
		const list = (await call(monitors)).current;
		expect(list.displayValue).toBe('1 down, 1 up');
		expect(list.items.map((i: { displayValue: string }) => i.displayValue)).toEqual([
			'Broken',
			'Website',
			'Old'
		]);
	});

	it('averages daily uptime per day for the heatmap', async () => {
		const { current, history } = await call(daily, '?days=2');
		expect(requests[0].url).toContain('days=2');
		expect(history).toHaveLength(2);
		expect(history[0].value.classification).toBe('unknown');
		expect(history[1].value).toMatchObject({ value: 75, classification: 'error' });
		expect(current.displayValue).toBe('75.00% · 2 days');
	});
});
