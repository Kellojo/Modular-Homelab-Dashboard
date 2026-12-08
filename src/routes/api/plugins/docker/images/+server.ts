import { formatFileSize, formatTimeAgo, pluralize } from '#lib/format';
import { createWidgetEndpoint } from '#lib/server/endpoints';
import { ValueState, type ListDataWidgetValue } from '#lib/types';
import { getImagesWithUsage, getTotalSize, sortItems } from '../DockerClient';

const ORDER = [ValueState.Error, ValueState.Warning, ValueState.Unknown, ValueState.Success];

export const GET = createWidgetEndpoint(async (): Promise<ListDataWidgetValue> => {
	const images = await getImagesWithUsage();
	const items = images.map((image) => {
		const name = image.repoTags?.length ? image.repoTags.join(', ') : 'N/A';
		return {
			displayValue: name,
			value: 1,
			classification: image.inUse ? ValueState.Success : ValueState.Unknown,
			tooltip: [
				name,
				image.inUse ? 'In use' : 'Not in use',
				`Created ${formatTimeAgo(image.created * 1000)}`,
				formatFileSize(image.size)
			].join('\n'),
			unit: ''
		};
	});

	return {
		displayValue: images.length
			? `${pluralize(images.length, 'image')}, ${formatFileSize(getTotalSize(images))}`
			: 'No images',
		items: sortItems(items, ORDER),
		emptyHint: 'Pulled and built images will show up here.'
	};
});
