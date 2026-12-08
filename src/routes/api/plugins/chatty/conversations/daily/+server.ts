import { formatDate, formatInteger } from '#lib/format';
import { createHistoryEndpoint } from '#lib/server/endpoints';
import { ValueState, type FillDataWidgetValue } from '#lib/types';
import { chatty } from '../../ChattyClient';

export const GET = createHistoryEndpoint(async () => {
	const [stats, url] = await Promise.all([chatty.getStatistics(), chatty.getBaseUrl()]);
	const total = stats.conversationsDaily.reduce((sum, day) => sum + day.count, 0);

	return {
		current: {
			...widgetValue(total, `Total conversations: ${formatInteger(total)}`),
			url: url ?? undefined
		},
		history: stats.conversationsDaily.map(({ date, count }) => ({
			timestamp: new Date(date),
			value: widgetValue(count, `Conversations on ${formatDate(date)}: ${formatInteger(count)}`)
		}))
	};
});

function widgetValue(count: number, tooltip: string): FillDataWidgetValue {
	return {
		displayValue: `${formatInteger(count)} conversations`,
		value: count,
		classification: count > 0 ? ValueState.Success : ValueState.Unknown,
		unit: '',
		tooltip
	};
}
