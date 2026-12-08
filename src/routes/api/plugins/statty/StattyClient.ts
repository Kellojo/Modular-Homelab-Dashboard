import { getSecret } from '#lib/server/secrets';
import { PluginClient } from '#lib/server/plugin-client';
import { ValueState } from '#lib/types';

// Statty (https://github.com/Kellojo/statty). Without an API key the plugin reads the public
// status page's data (public monitors only), like the Uptime Kuma plugin. With STATTY_API_KEY
// (scope `status:read`) it reads the REST API, which includes private monitors.

export type StattyStatus = 'up' | 'down' | 'pending' | 'unknown' | 'paused';
export type UptimeWindow = 'day' | 'week' | 'month';

export interface StattyDailyUptime {
	/** `YYYY-MM-DD` (UTC) */
	date: string;
	uptime: number | null;
	down: number;
}

export interface StattyMonitor {
	id: string;
	name: string;
	status: StattyStatus;
	latencyMs: number | null;
	lastCheckedAt: number | null;
	/** Share of up checks (0-100) per window; null without checks. */
	uptime: Record<UptimeWindow, number | null>;
	/** Daily buckets, oldest first; only when requested. */
	days?: StattyDailyUptime[];
	/** The latest check's error; only with an API key. */
	message?: string | null;
}

class StattyClient extends PluginClient {
	constructor() {
		super('statty', 'Statty', (): Record<string, string> => {
			const key = getSecret('STATTY_API_KEY');
			return key ? { Authorization: `Bearer ${key}` } : {};
		});
	}

	get authenticated(): boolean {
		return !!getSecret('STATTY_API_KEY');
	}

	/** All monitors the configured access can see, with daily uptime when `days` is given. */
	async getMonitors(days?: number): Promise<StattyMonitor[]> {
		if (this.authenticated) {
			const { monitors } = await this.json<{ monitors: StattyMonitor[] }>('/api/v1/monitors', {
				params: { recent: 0, days }
			});
			if (days && monitors.some((m) => !m.days)) {
				throw new Error('Daily uptime with an API key needs a Statty version newer than 0.3.1');
			}
			return monitors;
		}
		// The public route always returns daily buckets; ask for one day unless more are needed.
		const { monitors } = await this.json<{ monitors: StattyMonitor[] }>('/api/public/status', {
			params: { days: days ?? 1 }
		});
		return monitors;
	}

	/**
	 * The monitors a widget is about: all of them, or the one named by the `monitor` datafilter
	 * (its name, ignoring case, or its id).
	 */
	async getMonitorsFor(url: URL, days?: number): Promise<StattyMonitor[]> {
		const monitors = await this.getMonitors(days);
		const ref = url.searchParams.get('monitor')?.trim();
		if (!ref) return monitors;

		const monitor = monitors.find(
			(m) => m.id === ref || m.name.toLowerCase() === ref.toLowerCase()
		);
		if (!monitor) {
			const scope = this.authenticated
				? ''
				: ' (without an API key only public monitors are visible)';
			throw new Error(`No Statty monitor named "${ref}"${scope}`);
		}
		return [monitor];
	}

	/** Where a click on the widget leads: the monitor's page, the dashboard or the status page. */
	async linkFor(monitors: StattyMonitor[], url: URL): Promise<string> {
		if (!this.authenticated) return (await this.url('/status')).toString();
		const single = url.searchParams.has('monitor') && monitors.length === 1;
		return (await this.url(single ? `/monitors/${monitors[0].id}` : '/')).toString();
	}
}

export const statty = new StattyClient();

export const STATUS_LABEL: Record<StattyStatus, string> = {
	up: 'Up',
	down: 'Down',
	pending: 'Pending',
	unknown: 'Not checked yet',
	paused: 'Paused'
};

export function classifyStatus(status: StattyStatus): ValueState {
	if (status === 'up') return ValueState.Success;
	if (status === 'down') return ValueState.Error;
	if (status === 'pending') return ValueState.Warning;
	return ValueState.Unknown;
}

/** Monitors that are being checked (not paused, and checked at least once). */
export function activeMonitors(monitors: StattyMonitor[]): StattyMonitor[] {
	return monitors.filter((m) => m.status !== 'paused' && m.status !== 'unknown');
}

export function average(values: (number | null | undefined)[]): number | null {
	const known = values.filter((v): v is number => typeof v === 'number');
	return known.length ? known.reduce((sum, v) => sum + v, 0) / known.length : null;
}

export function parseWindow(url: URL): UptimeWindow {
	const window = url.searchParams.get('window');
	return window === 'week' || window === 'month' ? window : 'day';
}

export const WINDOW_LABEL: Record<UptimeWindow, string> = {
	day: '24 hours',
	week: '7 days',
	month: '30 days'
};
