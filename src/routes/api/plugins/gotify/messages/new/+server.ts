import { formatDate, formatInteger, pluralize } from '#lib/format';
import { createHistoryEndpoint } from '#lib/server/endpoints';
import { ValueState, type FillDataWidgetValue } from '#lib/types';
import { groupByDay, sinceFromUrl } from '#lib/server/dates';
import { gotify } from '../../GotifyClient';

export const GET = createHistoryEndpoint(async (requestUrl) => {
	const { since, days } = sinceFromUrl(requestUrl);
	const [messages, baseUrl] = await Promise.all([
		gotify.getMessagesSince(since),
		gotify.getBaseUrl()
	]);
	const url = baseUrl ?? undefined;

	return {
		current: widgetValue(messages.length, `Messages in the last ${pluralize(days, 'day')}`, url),
		history: groupByDay(messages, (message) => message.date).map(([day, dayMessages]) => ({
			timestamp: new Date(day),
			value: widgetValue(dayMessages.length, `Messages on ${formatDate(day)}`, url)
		}))
	};
});

function widgetValue(count: number, label: string, url?: string): FillDataWidgetValue {
	return {
		value: count,
		classification: count > 0 ? ValueState.Success : ValueState.Unknown,
		unit: 'Messages',
		displayValue: pluralize(count, 'message'),
		url,
		tooltip: `${label}: ${formatInteger(count)}`
	};
}
