import { formatInteger } from '#lib/format';
import { createWidgetEndpoint } from '#lib/server/endpoints';
import { ValueState, type FillDataWidgetValue } from '#lib/types';
import { airtrail } from '../../AirtrailClient';
import { flightUnit, formatCombined, sumByYear, yearPlusAllTooltip } from '../../helpers';

export const GET = createWidgetEndpoint(async (): Promise<FillDataWidgetValue> => {
	const [flights, url] = await Promise.all([airtrail.getAllFlights(), airtrail.getBaseUrl()]);
	const count = sumByYear(flights);

	return {
		value: count.thisYear,
		classification: count.overall > 0 ? ValueState.Success : ValueState.Unknown,
		unit: 'Flights',
		displayValue: formatCombined(count, flightUnit(count)),
		url: url ?? undefined,
		tooltip: yearPlusAllTooltip('Flights', count, formatInteger)
	};
});
