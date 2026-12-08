import { describe, expect, it } from 'vitest';
import { isCrossSiteRequest } from './csrf';

const post = (headers: Record<string, string>, method = 'POST') =>
	new Request('http://192.168.1.5:3000/settings?/save', {
		method,
		headers: { 'content-type': 'application/x-www-form-urlencoded', ...headers }
	});

describe('isCrossSiteRequest', () => {
	it('allows same-host forms over plain http (no ORIGIN needed)', () => {
		expect(
			isCrossSiteRequest(post({ host: '192.168.1.5:3000', origin: 'http://192.168.1.5:3000' }))
		).toBe(false);
		expect(isCrossSiteRequest(post({ 'sec-fetch-site': 'same-origin' }))).toBe(false);
	});

	it('allows the host a reverse proxy forwarded', () => {
		const request = post({
			host: 'dashboard:3000',
			'x-forwarded-host': 'home.example.com',
			origin: 'https://home.example.com'
		});
		expect(isCrossSiteRequest(request)).toBe(false);
	});

	it('blocks forms posted from another site', () => {
		expect(
			isCrossSiteRequest(post({ host: '192.168.1.5:3000', origin: 'https://evil.example' }))
		).toBe(true);
		expect(
			isCrossSiteRequest(
				post({ 'sec-fetch-site': 'cross-site', origin: 'http://192.168.1.5:3000' })
			)
		).toBe(true);
		expect(isCrossSiteRequest(post({ 'sec-fetch-site': 'same-site' }))).toBe(true);
		expect(isCrossSiteRequest(post({ host: '192.168.1.5:3000', origin: 'null' }))).toBe(true);
	});

	it('ignores safe methods, non-browser clients and preflighted content types', () => {
		expect(isCrossSiteRequest(post({ origin: 'https://evil.example' }, 'GET'))).toBe(false);
		expect(isCrossSiteRequest(post({ host: '192.168.1.5:3000' }))).toBe(false);
		expect(
			isCrossSiteRequest(
				post({ origin: 'https://evil.example', 'content-type': 'application/json' })
			)
		).toBe(false);
	});
});
