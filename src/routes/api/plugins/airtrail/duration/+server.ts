import { createWidgetEndpoint } from '#lib/server/endpoints';
import { ValueState, type FillDataWidgetValue } from '#lib/types';
import { airtrail } from '../AirtrailClient';
import { formatCombined, formatDuration, sumByYear, yearPlusAllTooltip } from '../helpers';

export const GET = createWidgetEndpoint(async (): Promise<FillDataWidgetValue> => {
	const [flights, url] = await Promise.all([airtrail.getAllFlights(), airtrail.getBaseUrl()]);
	const seconds = sumByYear(flights, (flight) => flight.duration ?? 0);

	return {
		value: seconds.thisYear,
		classification: seconds.overall > 0 ? ValueState.Success : ValueState.Unknown,
		unit: 'duration',
		displayValue: formatCombined(seconds, '', formatDuration),
		url: url ?? undefined,
		tooltip: yearPlusAllTooltip('Time in the air', seconds, formatDuration)
	};
});
