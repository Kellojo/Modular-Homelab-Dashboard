import { formatTimeAgo } from '#lib/format';
import { createWidgetEndpoint } from '#lib/server/endpoints';
import { ValueState, type ListDataWidgetValue } from '#lib/types';
import { getContainers, sortItems, type DockerContainer } from '../DockerClient';

const ORDER = [ValueState.Error, ValueState.Warning, ValueState.Success, ValueState.Unknown];

export const GET = createWidgetEndpoint(async (): Promise<ListDataWidgetValue> => {
	const containers = await getContainers();
	const items = containers.map((container) => ({
		displayValue: container.name,
		value: 1,
		classification: classify(container.state),
		tooltip: [describeState(container), `Image: ${container.image}`].filter(Boolean).join('\n'),
		unit: ''
	}));

	return {
		displayValue: summarize(containers),
		items: sortItems(items, ORDER),
		emptyHint: 'Containers on this Docker host will show up here.'
	};
});

/** "1 stopped, 7 running": problems first, like the list below it. */
function summarize(containers: DockerContainer[]): string {
	if (!containers.length) return 'No containers';
	const count = (states: string[]) => containers.filter((c) => states.includes(c.state)).length;
	const running = count(['running']);
	const stopped = count(['exited', 'created', 'dead']);
	const other = containers.length - running - stopped;
	return [
		stopped && `${stopped} stopped`,
		other && `${other} other`,
		running && `${running} running`
	]
		.filter(Boolean)
		.join(', ');
}

function classify(state: string): ValueState {
	if (state === 'running') return ValueState.Success;
	if (state === 'exited' || state === 'created') return ValueState.Warning;
	return ValueState.Unknown;
}

function describeState({ state, startedAt, finishedAt, createdAt }: DockerContainer): string {
	if (state === 'running') return `Started ${formatTimeAgo(startedAt)}`;
	if (state === 'exited') return `Exited ${formatTimeAgo(finishedAt)}`;
	if (state === 'created') return `Created ${formatTimeAgo(createdAt)}`;
	return '';
}
