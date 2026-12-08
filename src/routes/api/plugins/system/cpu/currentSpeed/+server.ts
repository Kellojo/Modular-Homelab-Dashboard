import * as si from 'systeminformation';
import { createWidgetEndpoint } from '#lib/server/endpoints';
import { ValueState, type FillDataWidgetValue } from '#lib/types';

export const GET = createWidgetEndpoint(async (): Promise<FillDataWidgetValue> => {
	const speed = await si.cpuCurrentSpeed();
	const displayValue = `${speed.avg.toFixed(2)} GHz`;
	return {
		value: speed.avg,
		classification: ValueState.Success,
		unit: 'GHz',
		displayValue,
		min: speed.min,
		max: speed.max,
		tooltip: `${displayValue} (min ${speed.min.toFixed(2)}, max ${speed.max.toFixed(2)} GHz)`
	};
});
