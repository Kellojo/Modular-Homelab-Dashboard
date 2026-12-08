import { createWidgetEndpoint } from '#lib/server/endpoints';
import { ValueState, type TextDataWidgetValue } from '#lib/types';
import { airtrail } from '../AirtrailClient';
import { estimateDistanceThisYear, flightUnit, formatCombined, sumByYear } from '../helpers';

export const GET = createWidgetEndpoint(async (): Promise<TextDataWidgetValue> => {
	const [stats, flights, url] = await Promise.all([
		airtrail.getStats(),
		airtrail.getAllFlights(),
		airtrail.getBaseUrl()
	]);
	const count = sumByYear(flights);
	const distance = estimateDistanceThisYear(count, stats.distanceKm);

	return {
		displayValue: `${formatCombined(count, flightUnit(count))}, ${formatCombined(distance, 'km')}`,
		classification: count.overall > 0 ? ValueState.Success : ValueState.Unknown,
		url: url ?? undefined
	};
});
