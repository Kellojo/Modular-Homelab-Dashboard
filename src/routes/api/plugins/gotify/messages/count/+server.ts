import { pluralize } from '#lib/format';
import { createWidgetEndpoint } from '#lib/server/endpoints';
import { ValueState, type FillDataWidgetValue } from '#lib/types';
import { sinceFromUrl } from '#lib/server/dates';
import { gotify } from '../../GotifyClient';

export const GET = createWidgetEndpoint(async (requestUrl): Promise<FillDataWidgetValue> => {
	const { since, days } = sinceFromUrl(requestUrl);
	const [messages, url] = await Promise.all([gotify.getMessagesSince(since), gotify.getBaseUrl()]);
	const count = messages.length;

	return {
		value: count,
		classification: count > 0 ? ValueState.Success : ValueState.Info,
		unit: 'Messages',
		displayValue: count === 0 ? 'No messages found' : pluralize(count, 'message'),
		url: url ?? undefined,
		tooltip: `${pluralize(count, 'message')} in the last ${pluralize(days, 'day')}`
	};
});
