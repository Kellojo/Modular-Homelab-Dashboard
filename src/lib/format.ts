import { filesize } from 'filesize';

const UNIT_SUFFIXES = ['K', 'M', 'B', 'T'];

/** 1234 -> "1.2K", 15300 -> "15K", 999999 -> "1M"; numbers below 1000 stay as they are. */
export function formatInteger(value: number): string {
	const abs = Math.abs(value);
	if (abs < 1000) return String(value);

	let exponent = Math.min(Math.floor(Math.log10(abs) / 3), UNIT_SUFFIXES.length);
	const scaled = abs / 1000 ** exponent;
	let rounded = scaled >= 10 ? Math.round(scaled) : Math.round(scaled * 10) / 10;
	if (rounded >= 1000 && exponent < UNIT_SUFFIXES.length) {
		rounded = 1;
		exponent++;
	}
	return `${value < 0 ? '-' : ''}${rounded}${UNIT_SUFFIXES[exponent - 1]}`;
}

export function formatFloat(value: number, decimals = 2): string {
	return value.toFixed(decimals);
}

export function formatFileSize(bytes: number, round = 2): string {
	return filesize(bytes, { round });
}

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
	['year', 365 * 24 * 3600],
	['month', 30 * 24 * 3600],
	['week', 7 * 24 * 3600],
	['day', 24 * 3600],
	['hour', 3600],
	['minute', 60],
	['second', 1]
];

/** "3 hours ago", "yesterday", "in 2 days". */
export function formatTimeAgo(date: Date | string | number, now = Date.now()): string {
	const seconds = (new Date(date).getTime() - now) / 1000;
	for (const [unit, size] of UNITS) {
		if (Math.abs(seconds) >= size || unit === 'second') {
			return relative.format(Math.round(seconds / size), unit);
		}
	}
	return '';
}

/** 24h clock time, e.g. "14:05". */
export function formatTime(date: Date | string): string {
	return new Date(date).toLocaleTimeString('en-GB', {
		hour: '2-digit',
		minute: '2-digit',
		hour12: false
	});
}

export function formatDate(date: Date | string): string {
	return new Date(date).toLocaleDateString('en-GB', {
		day: 'numeric',
		month: 'short',
		year: 'numeric'
	});
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
	return `${formatInteger(count)} ${count === 1 ? singular : plural}`;
}
