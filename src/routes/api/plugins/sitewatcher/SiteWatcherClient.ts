import { PluginClient } from '#lib/server/plugin-client';
import { ValueState } from '#lib/types';

interface StatusPage {
	totals: {
		successful: number;
		failed: number;
		unknown: number;
		sample_count: number;
		success_percent: number | null;
	};
	domains: { domain: string; current_state: string }[];
}

class SiteWatcherClient extends PluginClient {
	constructor() {
		super('sitewatcher', 'SiteWatcher');
	}

	// Only the operator's configured public page is fetched, never a request parameter.
	async getBaseUrl(): Promise<string | null> {
		const base = await super.getBaseUrl();
		if (!base) return null;
		let url: URL;
		try {
			url = new URL(base);
		} catch {
			throw new Error('SiteWatcher needs a valid public status-page URL');
		}
		if (
			!['http:', 'https:'].includes(url.protocol) ||
			url.username ||
			url.password ||
			url.search ||
			url.hash
		) {
			throw new Error(
				'SiteWatcher needs an HTTP(S) public status-page URL without credentials, query or fragment'
			);
		}
		url.pathname = url.pathname.replace(/\/+$/, '') + '/';
		return url.toString();
	}

	async getPage(): Promise<{ data: StatusPage; url: string }> {
		const url = (await this.url('')).toString();
		let data: StatusPage;
		try {
			// Use the shared timeout; don't follow redirects to a different resource.
			data = await this.json<StatusPage>('data', { params: { days: 1 }, redirect: 'error' });
		} catch {
			throw new Error('Could not read SiteWatcher public status data');
		}
		const totals = data?.totals;
		const counts = totals && [
			totals.successful,
			totals.failed,
			totals.unknown,
			totals.sample_count
		];
		const percent = totals?.success_percent;
		if (
			!counts?.every((n) => Number.isSafeInteger(n) && n >= 0) ||
			totals.successful + totals.failed + totals.unknown !== totals.sample_count ||
			(totals.successful + totals.failed === 0
				? percent !== null
				: typeof percent !== 'number' ||
					!Number.isFinite(percent) ||
					percent < 0 ||
					percent > 100) ||
			!Array.isArray(data.domains) ||
			!data.domains.every(
				(d) => d && typeof d.domain === 'string' && typeof d.current_state === 'string'
			)
		) {
			throw new Error('Invalid SiteWatcher public status data');
		}
		return { data, url };
	}
}

export const sitewatcher = new SiteWatcherClient();

export function stateDetails(state: string): { label: string; classification: ValueState } {
	if (state === 'available') return { label: 'Available', classification: ValueState.Success };
	if (state === 'unavailable') return { label: 'Unavailable', classification: ValueState.Error };
	if (state === 'paused') return { label: 'Paused', classification: ValueState.Unknown };
	return { label: 'No recent data', classification: ValueState.Unknown };
}
