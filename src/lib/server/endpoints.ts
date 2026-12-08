import { json, type RequestHandler } from '@sveltejs/kit';
import type { DataWidgetResponse, DataWidgetResponseHistoryPoint, WidgetValue } from '#lib/types';
import { getConfig } from './config';
import { errorMessage, logger } from './logger';

/** Query flag set by the scheduled refresh (see `refresh.ts`) to record a history point. */
export const ADD_TO_HISTORY_PARAM = 'addToHistory';

/** Minimum time between two recorded history points of one widget. */
const MIN_HISTORY_INTERVAL_MS = 500;

const historyStore = new Map<string, DataWidgetResponseHistoryPoint<WidgetValue>[]>();

/** Identifies a widget's data: its path plus its filters, without the history flag. */
function historyKey(url: URL): string {
	const params = new URLSearchParams(url.searchParams);
	params.delete(ADD_TO_HISTORY_PARAM);
	params.sort();
	const query = params.toString();
	return query ? `${url.pathname}?${query}` : url.pathname;
}

function recordHistory(key: string, value: WidgetValue, maxLength: number) {
	const history = historyStore.get(key) ?? [];
	historyStore.set(key, history);

	const last = history.at(-1);
	const now = new Date();
	if (last && now.getTime() - new Date(last.timestamp).getTime() < MIN_HISTORY_INTERVAL_MS) return;

	history.push({ timestamp: now, value });
	if (history.length > maxLength) history.splice(0, history.length - maxLength);
}

function handle(fn: (url: URL) => Promise<Response>): RequestHandler {
	return async ({ url }) => {
		try {
			return await fn(url);
		} catch (error) {
			const message = errorMessage(error);
			logger.error('WIDGET', `${url.pathname}: ${message}`);
			return json({ error: message }, { status: 500 });
		}
	};
}

/**
 * An endpoint for a widget that reports its current value. History is built up here on the
 * server, one point per scheduled refresh.
 */
export function createWidgetEndpoint<T extends WidgetValue>(
	fetchValue: (url: URL) => Promise<T>
): RequestHandler {
	return handle(async (url) => {
		const current = await fetchValue(url);
		const key = historyKey(url);

		if (url.searchParams.get(ADD_TO_HISTORY_PARAM) === 'true') {
			const { config } = await getConfig();
			recordHistory(key, current, config.historyLength);
		}

		const response: DataWidgetResponse<WidgetValue> = {
			current,
			history: historyStore.get(key) ?? []
		};
		return json(response);
	});
}

/**
 * An endpoint for a widget whose source already provides a history (e.g. daily counts), so
 * the response is passed through as is.
 */
export function createHistoryEndpoint<T extends WidgetValue>(
	fetchResponse: (url: URL) => Promise<DataWidgetResponse<T>>
): RequestHandler {
	return handle(async (url) => json(await fetchResponse(url)));
}
