import * as si from 'systeminformation';
import { createWidgetEndpoint } from '#lib/server/endpoints';
import {
	getValueStateLIB,
	TemperatureGradient,
	ValueState,
	type FillDataWidgetValue
} from '#lib/types';

export const GET = createWidgetEndpoint(async (): Promise<FillDataWidgetValue> => {
	const { main } = await si.cpuTemperature();
	const displayValue = main == null ? 'N/A' : `${main.toFixed(1)} °C`;
	return {
		value: main ?? 0,
		classification:
			main == null ? ValueState.Unknown : getValueStateLIB(main, { warning: 70, error: 90 }),
		unit: '°C',
		displayValue,
		min: 0,
		max: 100,
		tooltip: `CPU temperature: ${displayValue}`,
		gradient: TemperatureGradient
	};
});
