import { createWidgetEndpoint } from '#lib/server/endpoints';
import { getValueStateHIB, ValueState, type FillDataWidgetValue } from '#lib/types';
import { activeMonitors, average, parseWindow, statty, WINDOW_LABEL } from '../StattyClient';

/** Average uptime of all monitors (or the `monitor` filter's) over `window`: day, week or month. */
export const GET = createWidgetEndpoint(async (url): Promise<FillDataWidgetValue> => {
	const window = parseWindow(url);
	const monitors = await statty.getMonitorsFor(url);
	const uptime = average(activeMonitors(monitors).map((m) => m.uptime[window]));
	const scope = monitors.length === 1 ? monitors[0].name : `${monitors.length} monitors`;
	const base = { unit: '%', min: 0, max: 100, url: await statty.linkFor(monitors, url) };

	if (uptime === null) {
		return {
			...base,
			value: 0,
			classification: ValueState.Unknown,
			displayValue: 'N/A',
			tooltip: `No checks in the last ${WINDOW_LABEL[window]} (${scope})`
		};
	}
	return {
		...base,
		value: uptime,
		classification: getValueStateHIB(uptime, { warning: 97, error: 75 }),
		displayValue: `${uptime.toFixed(uptime === 100 ? 0 : 2)}%`,
		tooltip: `Uptime over the last ${WINDOW_LABEL[window]} (${scope}): ${uptime.toFixed(2)}%`
	};
});
