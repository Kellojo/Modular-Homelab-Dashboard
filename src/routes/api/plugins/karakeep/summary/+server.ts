import { pluralize } from '#lib/format';
import { createWidgetEndpoint } from '#lib/server/endpoints';
import { ValueState, type TextDataWidgetValue } from '#lib/types';
import { karakeep } from '../KarakeepApiClient';

export const GET = createWidgetEndpoint(async (): Promise<TextDataWidgetValue> => {
	const [bookmarks, lists, tags, url] = await Promise.all([
		karakeep.getAllBookmarks(),
		karakeep.getAllLists(),
		karakeep.getAllTags(),
		karakeep.getBaseUrl()
	]);

	const counts: [number, string][] = [
		[bookmarks.length, 'bookmark'],
		[lists.length, 'list'],
		[tags.length, 'tag']
	];

	return {
		classification: ValueState.Success,
		displayValue: counts
			.filter(([count]) => count > 0)
			.map(([count, singular]) => pluralize(count, singular))
			.join(', '),
		url: url ?? undefined
	};
});
