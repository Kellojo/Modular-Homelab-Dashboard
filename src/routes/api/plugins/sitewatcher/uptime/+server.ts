import { createWidgetEndpoint } from '#lib/server/endpoints';
import { getValueStateHIB, ValueState, type FillDataWidgetValue } from '#lib/types';
import { sitewatcher } from '../SiteWatcherClient';

export const GET = createWidgetEndpoint(async (): Promise<FillDataWidgetValue> => {
	const { data, url } = await sitewatcher.getPage();
	const percent = data.totals.success_percent;
	return {
		url,
		unit: '%',
		min: 0,
		max: 100,
		value: percent ?? 0,
		displayValue: percent === null ? 'N/A' : `${percent.toFixed(1)}%`,
		classification:
			percent === null ? ValueState.Unknown : getValueStateHIB(percent, { warning: 97, error: 75 }),
		tooltip:
			percent === null
				? 'No successful or failed HTTP samples in the last day'
				: `${data.totals.successful} successful / ${data.totals.successful + data.totals.failed} successful or failed HTTP samples (last day). Not a wall-time SLA.`
	};
});
