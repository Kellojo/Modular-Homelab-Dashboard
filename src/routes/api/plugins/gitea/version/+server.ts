import { createWidgetEndpoint } from '#lib/server/endpoints';
import { ValueState, type FillDataWidgetValue } from '#lib/types';
import { gitea } from '../GiteaClient';

export const GET = createWidgetEndpoint(async (): Promise<FillDataWidgetValue> => {
	const [version, url] = await Promise.all([gitea.getVersion(), gitea.getBaseUrl()]);
	return {
		value: version,
		classification: version ? ValueState.Success : ValueState.Error,
		displayValue: `v${version}`,
		url: url ?? undefined,
		unit: '',
		tooltip: `Gitea version v${version}`
	};
});
