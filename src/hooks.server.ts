import type { Handle, ServerInit } from '@sveltejs/kit/hooks';
import { building } from '$app/env';
import { isCrossSiteRequest } from '#lib/server/csrf';
import { errorMessage, logger } from '#lib/server/logger';
import { startScheduledRefresh } from '#lib/server/refresh';

declare global {
	var __dashboardRefreshStarted: boolean | undefined;
}

export const init: ServerInit = () => {
	// Guard against scheduling twice when the dev server reloads this module.
	if (building || globalThis.__dashboardRefreshStarted) return;
	globalThis.__dashboardRefreshStarted = true;

	// Not awaited: the first refresh may take a while and must not delay startup.
	startScheduledRefresh().catch((error) =>
		logger.error('CRON', `Failed to start the scheduled refresh: ${errorMessage(error)}`)
	);
};

export const handle: Handle = ({ event, resolve }) => {
	if (isCrossSiteRequest(event.request)) {
		return new Response('Cross-site form submissions are forbidden', { status: 403 });
	}
	return resolve(event);
};
