import * as si from 'systeminformation';
import { createWidgetEndpoint } from '#lib/server/endpoints';
import { CpuLoadGradient, getValueStateLIB, type FillDataWidgetValue } from '#lib/types';

export const GET = createWidgetEndpoint(async (): Promise<FillDataWidgetValue> => {
	const { currentLoad } = await si.currentLoad();
	const displayValue = `${currentLoad.toFixed(1)}%`;
	return {
		value: currentLoad,
		classification: getValueStateLIB(currentLoad, { warning: 50, error: 80 }),
		displayValue,
		unit: '%',
		min: 0,
		max: 100,
		tooltip: `CPU load: ${displayValue}`,
		gradient: CpuLoadGradient
	};
});
