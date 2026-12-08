import { formatDate } from '#lib/format';
import { createHistoryEndpoint } from '#lib/server/endpoints';
import { getValueStateHIB, ValueState, type FillDataWidgetValue } from '#lib/types';
import { average, statty } from '../../StattyClient';

/** Daily uptime over the last `days` days (default 90), for the heatmap. */
export const GET = createHistoryEndpoint(async (url) => {
	const days = Math.min(Math.max(Number(url.searchParams.get('days')) || 90, 1), 90);
	const monitors = await statty.getMonitorsFor(url, days);
	const link = await statty.linkFor(monitors, url);

	const series = Array.from({ length: days }, (_, i) => {
		const buckets = monitors.map((m) => m.days?.[i]);
		return {
			// Local noon of that UTC date, so it lands on the same calendar day in every time zone.
			date: new Date(`${buckets.find(Boolean)?.date ?? ''}T12:00:00`),
			uptime: average(buckets.map((b) => b?.uptime)),
			failures: buckets.reduce((sum, b) => sum + (b?.down ?? 0), 0)
		};
	});
	const overall = average(series.map((d) => d.uptime));

	return {
		current: {
			...value(overall, `Average daily uptime over ${days} days`),
			displayValue: overall === null ? 'N/A' : `${overall.toFixed(2)}% · ${days} days`,
			url: link
		},
		history: series
			.filter((d) => !Number.isNaN(d.date.getTime()))
			.map((d) => ({
				timestamp: d.date,
				value: value(
					d.uptime,
					`${formatDate(d.date)}: ${d.uptime === null ? 'no checks' : `${d.uptime.toFixed(2)}% uptime`}` +
						(d.failures ? `, ${d.failures} failed checks` : '')
				)
			}))
	};
});

function value(uptime: number | null, tooltip: string): FillDataWidgetValue {
	return {
		displayValue: uptime === null ? 'No checks' : `${uptime.toFixed(2)}%`,
		value: uptime ?? 0,
		classification:
			uptime === null ? ValueState.Unknown : getValueStateHIB(uptime, { warning: 99, error: 95 }),
		unit: '%',
		min: 0,
		max: 100,
		tooltip
	};
}
