import { createWidgetEndpoint } from '#lib/server/endpoints';
import { ValueState, type FillDataWidgetValue } from '#lib/types';
import { gitea } from '../../GiteaClient';

export const GET = createWidgetEndpoint(async (requestUrl): Promise<FillDataWidgetValue> => {
	const search = requestUrl.searchParams.get('search') ?? '';
	const [count, url] = await Promise.all([gitea.countRepos(search), gitea.getBaseUrl()]);

	return {
		value: count,
		classification: count > 0 ? ValueState.Success : ValueState.Error,
		unit: 'Repos',
		displayValue:
			count === 0
				? 'No repositories found'
				: `${count} ${count === 1 ? 'repository' : 'repositories'}`,
		min: 0,
		max: count,
		url: url ?? undefined,
		tooltip: `${count} repositories found${search ? ` for "${search}"` : ''}`
	};
});
