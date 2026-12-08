import { pluralize } from '#lib/format';
import { createWidgetEndpoint } from '#lib/server/endpoints';
import { bearerAuth, PluginClient } from '#lib/server/plugin-client';
import { ValueState, type FillDataWidgetValue } from '#lib/types';

class GotifyClient extends PluginClient {
	constructor() {
		super('gotify', 'Gotify', bearerAuth('GOTIFY_CLIENT_TOKEN'));
	}

	getAllApplications(): Promise<GotifyApplication[]> {
		return this.json<GotifyApplication[]>('/application');
	}

	getAllClients(): Promise<GotifyClientInfo[]> {
		return this.json<GotifyClientInfo[]>('/client');
	}

	/** Messages received since the given date, newest first. */
	async getMessagesSince(since: Date): Promise<GotifyMessage[]> {
		const messages: GotifyMessage[] = [];
		let cursor: number | undefined;
		do {
			const page = await this.json<GotifyMessageResponse>('/message', {
				params: { since: cursor }
			});
			const recent = page.messages.filter((message) => new Date(message.date) >= since);
			messages.push(...recent);
			// Pages are ordered newest first, so an older message means we're done.
			if (recent.length < page.messages.length) break;
			cursor = page.paging?.since || undefined;
		} while (cursor);
		return messages;
	}
}

export const gotify = new GotifyClient();

/** An endpoint counting configured Gotify applications or clients. */
export function createCountEndpoint(
	list: () => Promise<unknown[]>,
	{ unit, singular }: { unit: string; singular: string }
) {
	return createWidgetEndpoint(async (): Promise<FillDataWidgetValue> => {
		const [items, url] = await Promise.all([list(), gotify.getBaseUrl()]);
		const count = items.length;
		return {
			value: count,
			classification: count > 0 ? ValueState.Success : ValueState.Error,
			unit,
			displayValue: count === 0 ? `No ${singular}s found` : pluralize(count, singular),
			min: 0,
			max: count,
			url: url ?? undefined,
			tooltip: `${pluralize(count, singular)} configured in Gotify`
		};
	});
}

export interface GotifyApplication {
	id: number;
	name: string;
	description: string;
	internal: boolean;
	image: string;
	defaultPriority: number;
	lastUsed: string;
}

export interface GotifyClientInfo {
	id: number;
	name: string;
	lastUsed: string;
}

interface GotifyMessageResponse {
	paging: { size: number; since: number; limit: number };
	messages: GotifyMessage[];
}

export interface GotifyMessage {
	id: number;
	appid: number;
	message: string;
	title: string;
	priority: number;
	date: string;
}
