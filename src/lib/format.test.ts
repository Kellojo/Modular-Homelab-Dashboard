import { describe, expect, it } from 'vitest';
import { formatInteger, formatTimeAgo, pluralize } from './format';

describe('formatInteger', () => {
	it.each([
		[0, '0'],
		[999, '999'],
		[1234, '1.2K'],
		[15_300, '15K'],
		[999_999, '1M'],
		[2_500_000, '2.5M'],
		[-4200, '-4.2K']
	])('%d -> %s', (value, expected) => {
		expect(formatInteger(value)).toBe(expected);
	});
});

describe('formatTimeAgo', () => {
	const now = new Date('2026-12-08T12:00:00Z').getTime();

	it('says "ago" exactly once', () => {
		expect(formatTimeAgo(now - 3 * 3600_000, now)).toBe('3 hours ago');
	});

	it('uses natural words for adjacent days', () => {
		expect(formatTimeAgo(now - 24 * 3600_000, now)).toBe('yesterday');
	});
});

describe('pluralize', () => {
	it('picks singular or plural', () => {
		expect(pluralize(1, 'flight')).toBe('1 flight');
		expect(pluralize(6, 'flight')).toBe('6 flights');
		expect(pluralize(12_000, 'entity', 'entities')).toBe('12K entities');
	});
});
