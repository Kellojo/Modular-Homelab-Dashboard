import { pluralize } from '#lib/format';
import { createWidgetEndpoint } from '#lib/server/endpoints';
import { bearerAuth, fetchAllPages, PluginClient } from '#lib/server/plugin-client';
import { ValueState, type FillDataWidgetValue } from '#lib/types';

class KarakeepClient extends PluginClient {
	constructor() {
		super('karakeep', 'Karakeep', bearerAuth('KARAKEEP_API_KEY'));
	}

	getAllBookmarks(): Promise<KarakeepBookmark[]> {
		return fetchAllPages(async (cursor) => {
			const page = await this.json<{ bookmarks: KarakeepBookmark[]; nextCursor: string | null }>(
				'/api/v1/bookmarks',
				{ params: { cursor: cursor ?? undefined } }
			);
			return { cursor: page.nextCursor, results: page.bookmarks };
		});
	}

	getAllTags(): Promise<KarakeepTag[]> {
		return fetchAllPages(async (cursor) => {
			const page = await this.json<{ tags: KarakeepTag[]; nextCursor?: string | null }>(
				'/api/v1/tags',
				{ params: { cursor: cursor ?? undefined } }
			);
			return { cursor: page.nextCursor, results: page.tags };
		});
	}

	async getAllLists(): Promise<KarakeepList[]> {
		return (await this.json<{ lists: KarakeepList[] }>('/api/v1/lists')).lists;
	}
}

export const karakeep = new KarakeepClient();

/** An endpoint counting bookmarks, lists or tags. */
export function createCountEndpoint(list: () => Promise<unknown[]>, singular: string) {
	return createWidgetEndpoint(async (): Promise<FillDataWidgetValue> => {
		const [items, url] = await Promise.all([list(), karakeep.getBaseUrl()]);
		const displayValue = pluralize(items.length, singular);
		return {
			value: items.length,
			classification: ValueState.Success,
			unit: '',
			displayValue,
			url: url ?? undefined,
			tooltip: displayValue
		};
	});
}

export interface KarakeepBookmark {
	id: string;
}

export interface KarakeepList {
	id: string;
	name: string;
	description: string;
	icon: string;
}

export interface KarakeepTag {
	id: string;
}
