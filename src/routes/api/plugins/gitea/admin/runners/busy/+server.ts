import { createWidgetEndpoint } from '#lib/server/endpoints';
import { ValueState, type FillDataWidgetValue } from '#lib/types';
import { gitea } from '../../../GiteaClient';

export const GET = createWidgetEndpoint(async (): Promise<FillDataWidgetValue> => {
	const [runners, url] = await Promise.all([gitea.getAllRunners(), gitea.getBaseUrl()]);
	const busy = runners.filter((runner) => runner.busy).length;
	const idle = runners.length - busy;
	const runnersText = (count: number) => `${count} runner${count === 1 ? '' : 's'}`;

	let displayValue = `${busy} busy, ${idle} idle`;
	if (runners.length === 0) displayValue = 'No runners found';
	else if (busy === 0) displayValue = `${runnersText(idle)} idle`;
	else if (idle === 0) displayValue = `${runnersText(busy)} busy`;

	return {
		value: runners.length,
		classification:
			busy > 0 ? ValueState.Warning : idle > 0 ? ValueState.Success : ValueState.Error,
		unit: '',
		displayValue,
		min: 0,
		max: runners.length,
		url: url ?? undefined,
		tooltip: `Total runners: ${runners.length} (Busy: ${busy}, Idle: ${idle})`
	};
});
