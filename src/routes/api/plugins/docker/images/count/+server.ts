import { pluralize } from '#lib/format';
import { createWidgetEndpoint } from '#lib/server/endpoints';
import { ValueState, type FillDataWidgetValue } from '#lib/types';
import { getImages } from '../../DockerClient';

export const GET = createWidgetEndpoint(async (): Promise<FillDataWidgetValue> => {
	const count = (await getImages()).length;
	return {
		value: count,
		classification: ValueState.Success,
		unit: 'images',
		displayValue: `${count}`,
		tooltip: pluralize(count, 'image')
	};
});
