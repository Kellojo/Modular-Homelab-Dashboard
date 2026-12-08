import { pluralize } from '#lib/format';
import { createWidgetEndpoint } from '#lib/server/endpoints';
import { ValueState, type FillDataWidgetValue } from '#lib/types';
import { getContainers } from '../../DockerClient';

export const GET = createWidgetEndpoint(async (): Promise<FillDataWidgetValue> => {
	const count = (await getContainers()).length;
	return {
		value: count,
		classification: ValueState.Success,
		unit: 'containers',
		displayValue: `${count}`,
		tooltip: pluralize(count, 'container')
	};
});
