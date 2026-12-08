import { formatTimeAgo } from '#lib/format';
import { createWidgetEndpoint } from '#lib/server/endpoints';
import type { FillDataWidgetValue, ListDataWidgetValue } from '#lib/types';
import { classifyStatus, STATUS_LABEL, statty, type StattyMonitor } from '../StattyClient';

const ORDER = ['down', 'pending', 'up', 'unknown', 'paused'];

/** Every monitor with its status, worst first. */
export const GET = createWidgetEndpoint(async (url): Promise<ListDataWidgetValue> => {
	const monitors = await statty.getMonitorsFor(url);
	const sorted = [...monitors].sort(
		(a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || a.name.localeCompare(b.name)
	);
	const count = (status: StattyMonitor['status']) =>
		monitors.filter((m) => m.status === status).length;
	const parts = [
		count('down') && `${count('down')} down`,
		count('pending') && `${count('pending')} pending`,
		`${count('up')} up`
	].filter(Boolean);

	return {
		displayValue: monitors.length ? parts.join(', ') : 'No monitors',
		url: await statty.linkFor(monitors, url),
		items: sorted.map((m): FillDataWidgetValue => ({
			displayValue: m.name,
			value: m.latencyMs ?? 0,
			classification: classifyStatus(m.status),
			unit: 'ms',
			tooltip: describe(m)
		}))
	};
});

function describe(m: StattyMonitor): string {
	return [
		[STATUS_LABEL[m.status], m.latencyMs !== null && `${m.latencyMs} ms`]
			.filter(Boolean)
			.join(' · '),
		m.uptime.day !== null && `Uptime: ${m.uptime.day}% (24h), ${m.uptime.month ?? '–'}% (30d)`,
		m.message,
		m.lastCheckedAt && `Checked ${formatTimeAgo(m.lastCheckedAt)}`
	]
		.filter(Boolean)
		.join('\n');
}
