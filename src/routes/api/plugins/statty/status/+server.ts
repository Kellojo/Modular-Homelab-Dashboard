import { createWidgetEndpoint } from '#lib/server/endpoints';
import { ValueState, type TextDataWidgetValue } from '#lib/types';
import { activeMonitors, statty } from '../StattyClient';

/** One line for everything: all operational, some down, or a full outage (like Statty's own). */
export const GET = createWidgetEndpoint(async (url): Promise<TextDataWidgetValue> => {
	const monitors = await statty.getMonitorsFor(url);
	const active = activeMonitors(monitors);
	const down = active.filter((m) => m.status === 'down');
	const pending = active.filter((m) => m.status === 'pending');
	const link = await statty.linkFor(monitors, url);

	if (active.length === 0) {
		return { displayValue: 'No data yet', classification: ValueState.Unknown, url: link };
	}
	if (down.length === active.length) {
		return { displayValue: 'Major outage', classification: ValueState.Error, url: link };
	}
	if (down.length === 1 && monitors.length > 1) {
		return { displayValue: `${down[0].name} is down`, classification: ValueState.Error, url: link };
	}
	if (down.length) {
		return {
			displayValue: `${down.length} of ${active.length} down`,
			classification: ValueState.Error,
			url: link
		};
	}
	if (pending.length) {
		return {
			displayValue: `${pending.length} degraded`,
			classification: ValueState.Warning,
			url: link
		};
	}
	return {
		displayValue: monitors.length === 1 ? 'Operational' : 'All systems operational',
		classification: ValueState.Success,
		url: link
	};
});
