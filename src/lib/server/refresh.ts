import cron from 'node-cron';
import type { RequestEvent, RequestHandler } from '@sveltejs/kit';
import { getWidgetDataUrl } from '#lib/types';
import { getConfig } from './config';
import { ADD_TO_HISTORY_PARAM } from './endpoints';
import { errorMessage, logger } from './logger';

// Every plugin endpoint, loaded lazily. Calling them directly (instead of over HTTP) keeps the
// refresh independent of the port and host the server listens on.
const endpoints = import.meta.glob<{ GET?: RequestHandler }>(
	'/src/routes/api/plugins/**/+server.ts'
);

/** Starts the scheduled refresh that records a history point for every data widget. */
export async function startScheduledRefresh() {
	const { config } = await getConfig();
	if (!cron.validate(config.refreshCron)) {
		logger.error(
			'CRON',
			`Invalid refreshCron expression "${config.refreshCron}", refresh disabled`
		);
		return;
	}

	logger.info('CRON', `Scheduling widget refresh: ${config.refreshCron}`);
	cron.schedule(config.refreshCron, refreshAll, { noOverlap: true });
	await refreshAll();
}

async function refreshAll() {
	const { widgets } = await getConfig();
	const started = performance.now();

	const urls = new Set<string>();
	for (const widget of widgets) {
		if (widget.type !== 'datawidget' || !widget.datasource || !widget.datapoint) continue;
		urls.add(getWidgetDataUrl(widget.datasource, widget.datapoint, widget.datafilters));
	}

	const results = await Promise.all([...urls].map(refreshWidget));
	const failed = results.filter((ok) => !ok).length;
	const duration = (performance.now() - started).toFixed(0);
	const summary = `Refreshed ${urls.size - failed}/${urls.size} widgets in ${duration}ms`;
	if (failed) logger.warn('CRON', summary);
	else logger.success('CRON', summary);
}

async function refreshWidget(path: string): Promise<boolean> {
	const url = new URL(path, 'http://dashboard.local');
	url.searchParams.set(ADD_TO_HISTORY_PARAM, 'true');

	const load = endpoints[`/src/routes${url.pathname}/+server.ts`];
	if (!load) {
		logger.warn('CRON', `No plugin endpoint found for ${url.pathname}`);
		return false;
	}

	try {
		const { GET } = await load();
		const response = await GET?.({ url } as RequestEvent);
		return response?.ok ?? false;
	} catch (error) {
		logger.error('CRON', `Error refreshing ${url.pathname}: ${errorMessage(error)}`);
		return false;
	}
}
