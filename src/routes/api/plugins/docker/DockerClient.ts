import * as si from 'systeminformation';
import { ValueState, type FillDataWidgetValue } from '#lib/types';

export type DockerContainer = si.Systeminformation.DockerContainerData;
export type DockerImage = si.Systeminformation.DockerImageData & { inUse: boolean };

export function getContainers(): Promise<DockerContainer[]> {
	return si.dockerContainers(true);
}

export function getImages(): Promise<si.Systeminformation.DockerImageData[]> {
	return si.dockerImages(true);
}

/** All images, flagged with whether any container (running or not) uses them. */
export async function getImagesWithUsage(): Promise<DockerImage[]> {
	const [images, containers] = await Promise.all([getImages(), getContainers()]);
	const usedImageIds = new Set(containers.map((container) => container.imageID));
	return images.map((image) => ({ ...image, inUse: usedImageIds.has(image.id) }));
}

export function getTotalSize(images: si.Systeminformation.DockerImageData[]): number {
	return images.reduce((total, image) => total + (image.size || 0), 0);
}

/** Sorts list items by classification (in the given order), then by name. */
export function sortItems(
	items: FillDataWidgetValue[],
	order: ValueState[]
): FillDataWidgetValue[] {
	return items.sort(
		(a, b) =>
			order.indexOf(a.classification) - order.indexOf(b.classification) ||
			a.displayValue.localeCompare(b.displayValue)
	);
}
