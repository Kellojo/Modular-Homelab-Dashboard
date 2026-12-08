import { formatFileSize } from '#lib/format';
import { createWidgetEndpoint } from '#lib/server/endpoints';
import { ValueState, type FillDataWidgetValue } from '#lib/types';
import { getImages, getTotalSize } from '../../DockerClient';

export const GET = createWidgetEndpoint(async (): Promise<FillDataWidgetValue> => {
	const size = formatFileSize(getTotalSize(await getImages()));
	return {
		value: size,
		classification: ValueState.Success,
		unit: '',
		displayValue: size,
		tooltip: `Total size of all images: ${size}`
	};
});
