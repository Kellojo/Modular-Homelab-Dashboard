import type { RequestEvent } from '@sveltejs/kit';
import { afterEach, describe, expect, it, vi } from 'vitest';

const config = vi.hoisted(() => ({ url: 'https://monitor.example/public/demo' }));
vi.mock('#lib/server/config', () => ({ getPluginConfig: async () => config }));
vi.mock('#lib/server/logger', () => ({
	logger: { error: vi.fn() },
	errorMessage: (error: Error) => error.message
}));
import { GET as uptime } from './uptime/+server';
import { GET as monitors } from './monitors/+server';

const page = (successful = 9, failed = 1, unknown = 0) => ({
	totals: {
		successful,
		failed,
		unknown,
		sample_count: successful + failed + unknown,
		success_percent: successful + failed ? (successful / (successful + failed)) * 100 : null
	},
	domains: [{ domain: 'example.com', current_state: 'available', latest_availability: false }]
});
const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);
const event = { url: new URL('http://dashboard/api/plugins/sitewatcher/test') } as RequestEvent;
const call = async (handler = uptime) => {
	const response = await handler(event);
	return { status: response.status, body: await response.json() };
};

afterEach(() => {
	fetchMock.mockReset();
	config.url = 'https://monitor.example/public/demo';
});

describe('SiteWatcher public status page', () => {
	it.each(['', '/'])('keeps the public page path and uses no auth (%s)', async (slash) => {
		config.url += slash;
		fetchMock.mockResolvedValue(Response.json(page(10, 0)));
		const { body } = await call();
		expect(body.current).toMatchObject({
			value: 100,
			displayValue: '100.0%',
			classification: 'success'
		});
		expect(body.current.url).toBe('https://monitor.example/public/demo/');
		const [url, init] = fetchMock.mock.calls[0];
		expect(url.toString()).toBe('https://monitor.example/public/demo/data?days=1');
		expect([...init.headers]).toEqual([]);
		expect(init.signal).toBeInstanceOf(AbortSignal);
		expect(init.redirect).toBe('error');
	});

	it('reports failed samples without treating a percentage as current status', async () => {
		fetchMock.mockResolvedValue(Response.json(page(0, 10)));
		expect((await call()).body.current).toMatchObject({ value: 0, classification: 'error' });
	});

	it.each([0, 8])('shows N/A without known HTTP samples (%i unknown)', async (unknown) => {
		fetchMock.mockResolvedValue(Response.json(page(0, 0, unknown)));
		expect((await call()).body.current).toMatchObject({
			displayValue: 'N/A',
			classification: 'unknown'
		});
	});

	it('uses current_state, preserving paused, stale and unfamiliar states as unknown', async () => {
		const data = page();
		data.domains = ['available', 'unavailable', 'paused', 'no_recent_data', 'future_state'].map(
			(state) => ({
				domain: state,
				current_state: state,
				latest_availability: state !== 'available'
			})
		);
		fetchMock.mockResolvedValue(Response.json(data));
		const { body } = await call(monitors);
		expect(
			body.current.items.map((item: { classification: string }) => item.classification)
		).toEqual(['success', 'error', 'unknown', 'unknown', 'unknown']);
		expect(body.current.items.map((item: { value: string }) => item.value)).toEqual([
			'Available',
			'Unavailable',
			'Paused',
			'No recent data',
			'No recent data'
		]);
	});

	it.each([
		{},
		null,
		{ ...page(), totals: { ...page().totals, success_percent: undefined } },
		{ ...page(), totals: { ...page().totals, success_percent: 101 } },
		{ ...page(), totals: { ...page().totals, successful: -1 } },
		{ ...page(), totals: { ...page().totals, sample_count: 0 } },
		{ ...page(), domains: [{}] }
	])('rejects malformed responses rather than inventing healthy data: %j', async (data) => {
		fetchMock.mockResolvedValue(Response.json(data));
		expect(await call()).toMatchObject({
			status: 500,
			body: { error: 'Invalid SiteWatcher public status data' }
		});
	});

	it.each(['offline', 'invalid JSON', 'HTTP error'])('fails safely on %s', async (failure) => {
		if (failure === 'offline') fetchMock.mockRejectedValue(new Error('private upstream details'));
		else
			fetchMock.mockResolvedValue(
				new Response('private upstream details', { status: failure === 'HTTP error' ? 503 : 200 })
			);
		expect(await call()).toEqual({
			status: 500,
			body: { error: 'Could not read SiteWatcher public status data' }
		});
	});

	it.each([
		'file:///etc/passwd',
		'https://user:secret@example.com/demo',
		'https://example.com/demo?token=secret'
	])('rejects unsafe configuration without fetching it', async (url) => {
		config.url = url;
		const { status, body } = await call();
		expect(status).toBe(500);
		expect(body.error).not.toContain('secret');
		expect(fetchMock).not.toHaveBeenCalled();
	});
});
