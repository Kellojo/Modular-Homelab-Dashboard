import { formatInteger, pluralize } from '#lib/format';
import { createWidgetEndpoint } from '#lib/server/endpoints';
import { PluginClient } from '#lib/server/plugin-client';
import { ValueState, type FillDataWidgetValue } from '#lib/types';

class ChattyClient extends PluginClient {
	constructor() {
		super('chatty', 'Chatty');
	}

	getStatistics(): Promise<ChattyStatistics> {
		return this.json<ChattyStatistics>('/api/statistics');
	}
}

export const chatty = new ChattyClient();

/** An endpoint showing one of the counters from Chatty's statistics. */
export function createCountEndpoint(
	pick: (stats: ChattyStatistics) => number,
	options: {
		unit: string;
		singular: string;
		tooltip: string;
		/** Always classify as info instead of success/unknown depending on the count. */
		informational?: boolean;
	}
) {
	return createWidgetEndpoint(async (): Promise<FillDataWidgetValue> => {
		const [stats, url] = await Promise.all([chatty.getStatistics(), chatty.getBaseUrl()]);
		const count = pick(stats);
		const classification = options.informational
			? ValueState.Info
			: count > 0
				? ValueState.Success
				: ValueState.Unknown;

		return {
			value: count,
			classification,
			unit: options.unit,
			displayValue: pluralize(count, options.singular),
			url: url ?? undefined,
			tooltip: `${options.tooltip}: ${formatInteger(count)}`
		};
	});
}

export interface ChattyStatistics {
	proxyRequests: number;
	providers: number;
	customMappings: number;
	overallModels: number;
	conversations: number;
	conversationsDaily: ChattyDailyCount[];
}

export interface ChattyDailyCount {
	date: string;
	count: number;
}
