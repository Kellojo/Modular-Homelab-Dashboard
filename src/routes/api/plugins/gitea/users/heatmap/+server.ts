import { formatDate, formatInteger } from '#lib/format';
import { createHistoryEndpoint } from '#lib/server/endpoints';
import { ValueState, type FillDataWidgetValue } from '#lib/types';
import { gitea } from '../../GiteaClient';

export const GET = createHistoryEndpoint(async (requestUrl) => {
	const username = requestUrl.searchParams.get('username');
	if (!username) throw new Error('datafilters.username is required for the heatmap');

	const [heatmap, url] = await Promise.all([gitea.getUserHeatmap(username), gitea.getBaseUrl()]);
	const total = Object.values(heatmap).reduce((sum, count) => sum + count, 0);

	return {
		current: {
			...widgetValue(total, `Total contributions: ${formatInteger(total)}`),
			url: url ?? undefined
		},
		history: Object.entries(heatmap).map(([day, count]) => ({
			timestamp: new Date(day),
			value: widgetValue(count, `Contributions on ${formatDate(day)}: ${formatInteger(count)}`)
		}))
	};
});

function widgetValue(contributions: number, tooltip: string): FillDataWidgetValue {
	return {
		displayValue: `${formatInteger(contributions)} contributions`,
		value: contributions,
		classification: ValueState.Success,
		unit: '',
		tooltip
	};
}
