import { formatInteger } from '#lib/format';
import { createWidgetEndpoint } from '#lib/server/endpoints';
import { ValueState, type FillDataWidgetValue } from '#lib/types';
import { airtrail } from '../AirtrailClient';
import {
	estimateDistanceThisYear,
	formatCombined,
	sumByYear,
	yearPlusAllTooltip
} from '../helpers';

export const GET = createWidgetEndpoint(async (): Promise<FillDataWidgetValue> => {
	const [stats, flights, url] = await Promise.all([
		airtrail.getStats(),
		airtrail.getAllFlights(),
		airtrail.getBaseUrl()
	]);
	const distance = estimateDistanceThisYear(sumByYear(flights), stats.distanceKm);
	const hasData = stats.flights > 0 && stats.distanceKm > 0;

	return {
		value: hasData ? distance.thisYear : 0,
		classification: hasData ? ValueState.Success : ValueState.Unknown,
		unit: 'km',
		displayValue: hasData ? formatCombined(distance, 'km') : '0 km',
		url: url ?? undefined,
		tooltip: hasData
			? yearPlusAllTooltip('Distance', distance, (v) => `${formatInteger(v)} km`)
			: 'Distance: 0 km all time'
	};
});
