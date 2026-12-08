import { createWidgetEndpoint } from '#lib/server/endpoints';
import { getValueStateLIB, ValueState, type FillDataWidgetValue } from '#lib/types';
import { activeMonitors, average, statty } from '../StattyClient';

/** Latest response time of a monitor (`monitor` filter), or the average of all monitors. */
export const GET = createWidgetEndpoint(async (url): Promise<FillDataWidgetValue> => {
	const monitors = await statty.getMonitorsFor(url);
	const latencies = activeMonitors(monitors).flatMap((m) => m.latencyMs ?? []);
	const latency = average(latencies);
	const scope =
		monitors.length === 1 ? monitors[0].name : `average of ${latencies.length} monitors`;
	const link = await statty.linkFor(monitors, url);

	if (latency === null) {
		return {
			value: 0,
			classification: ValueState.Unknown,
			displayValue: 'N/A',
			unit: 'ms',
			min: 0,
			url: link,
			tooltip: `No response time (${scope})`
		};
	}
	const rounded = Math.round(latency);
	return {
		value: rounded,
		classification: getValueStateLIB(rounded, { warning: 1000, error: 3000 }),
		displayValue: `${rounded} ms`,
		unit: 'ms',
		min: 0,
		url: link,
		tooltip: `Response time (${scope}): ${rounded} ms`
	};
});
