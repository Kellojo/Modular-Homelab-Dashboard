import { getSecret } from '#lib/server/secrets';
import { formatInteger } from '#lib/format';
import { createHistoryEndpoint } from '#lib/server/endpoints';
import { errorMessage, logger } from '#lib/server/logger';
import { HttpError, PluginClient } from '#lib/server/plugin-client';
import { ValueState, type FillDataWidgetValue } from '#lib/types';

const SCOPE = 'PIHOLE';

/* ------------------------------------------------------------------ session handling */

// Pi-hole limits the number of concurrent API sessions, so one session is shared by all
// requests and only renewed when it expired or was invalidated.

/** Client without session header, used for the auth endpoints themselves. */
const authApi = new PluginClient('pihole', 'Pi-hole');

let session: { sid: string; expiresAt: number } | null = null;
let pendingLogin: Promise<string> | null = null;

async function login(): Promise<string> {
	logger.info(SCOPE, 'Not authenticated with the Pi-hole API, authenticating...');
	let response: PiholeAuthResponse;
	try {
		response = await authApi.json<PiholeAuthResponse>('/api/auth', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ password: getSecret('PIHOLE_PASSWORD') ?? '' })
		});
	} catch (e) {
		if (e instanceof HttpError && e.status === 429) {
			throw new Error('Rate limit exceeded while authenticating with the Pi-hole API', {
				cause: e
			});
		}
		throw e;
	}

	if (!response.session.valid)
		throw new Error('Invalid Pi-hole credentials, check PIHOLE_PASSWORD on the settings page');

	const sid = response.session.sid ?? '';
	session = { sid, expiresAt: Date.now() + response.session.validity * 1000 };
	logger.success(SCOPE, 'Authenticated with the Pi-hole API');
	return sid;
}

async function logout(sid: string): Promise<void> {
	try {
		await authApi.fetch('/api/auth', { method: 'DELETE', headers: { sid } });
		logger.info(SCOPE, 'Logged out from the Pi-hole API');
	} catch (e) {
		logger.error(SCOPE, `Error logging out from the Pi-hole API: ${errorMessage(e)}`);
	}
}

/** The current session id, logging in first when needed. Concurrent callers share one login. */
async function getSessionId(): Promise<string> {
	if (session && Date.now() >= session.expiresAt) {
		const { sid } = session;
		session = null;
		logger.info(SCOPE, 'Pi-hole session expired');
		await logout(sid);
	}
	if (session) return session.sid;

	pendingLogin ??= login().finally(() => (pendingLogin = null));
	return pendingLogin;
}

/* ------------------------------------------------------------------ client */

class PiholeClient extends PluginClient {
	constructor() {
		super('pihole', 'Pi-hole', async () => ({ sid: await getSessionId() }));
	}

	/** The Pi-hole admin interface, for click-through links. */
	async getAdminUrl(): Promise<string | undefined> {
		const base = await this.getBaseUrl();
		return base ? new URL('/admin', base).toString() : undefined;
	}

	/** GET with the session, logging in again once if Pi-hole no longer accepts it. */
	private async get<T>(path: string): Promise<T> {
		try {
			return await this.json<T>(path);
		} catch (e) {
			if (!(e instanceof HttpError) || e.status !== 401) throw e;
			logger.info(SCOPE, 'Pi-hole session no longer valid, authenticating again');
			session = null;
			return this.json<T>(path);
		}
	}

	async getSessionCount(): Promise<number> {
		return (await this.get<{ sessions: object[] }>('/api/auth/sessions')).sessions.length;
	}

	getStatsSummary(): Promise<PiholeStatsSummary> {
		return this.get<PiholeStatsSummary>('/api/stats/summary');
	}

	/** Query counts of the last 24 hours, summed per hour, oldest first. */
	async getHourlyHistory(): Promise<PiholeHistoryEntry[]> {
		const { history } = await this.get<{ history: PiholeHistoryEntry[] }>('/api/history');

		const byHour = new Map<number, PiholeHistoryEntry>();
		for (const entry of history) {
			const hour = new Date(entry.timestamp * 1000);
			hour.setMinutes(0, 0, 0);
			const timestamp = hour.getTime() / 1000;

			const sum = byHour.get(timestamp) ?? {
				timestamp,
				total: 0,
				cached: 0,
				blocked: 0,
				forwarded: 0
			};
			sum.total += entry.total;
			sum.cached += entry.cached;
			sum.blocked += entry.blocked;
			sum.forwarded += entry.forwarded;
			byHour.set(timestamp, sum);
		}
		return [...byHour.values()].sort((a, b) => a.timestamp - b.timestamp);
	}
}

export const pihole = new PiholeClient();

/* ------------------------------------------------------------------ endpoints */

type HistoryField = 'total' | 'cached' | 'blocked' | 'forwarded';

/** An endpoint with the hourly history of one query counter, `current` being the 24h total. */
export function createQueryHistoryEndpoint(
	field: HistoryField,
	label: string,
	formatTotal: (sum: number, history: PiholeHistoryEntry[]) => string = formatInteger
) {
	return createHistoryEndpoint(async () => {
		const [history, url] = await Promise.all([pihole.getHourlyHistory(), pihole.getAdminUrl()]);
		const sum = history.reduce((total, entry) => total + entry[field], 0);
		const displayValue = formatTotal(sum, history);

		return {
			current: {
				...widgetValue(sum, displayValue, `${label} in the last 24 hours: ${displayValue}`),
				url
			},
			history: history.map((entry) => {
				const timestamp = new Date(entry.timestamp * 1000);
				const value = formatInteger(entry[field]);
				return {
					timestamp,
					value: widgetValue(
						entry[field],
						value,
						`${label} at ${timestamp.toLocaleString()}: ${value}`
					)
				};
			})
		};
	});
}

export function widgetValue(
	value: number,
	displayValue: string,
	tooltip: string,
	unit = ''
): FillDataWidgetValue {
	return { value, displayValue, tooltip, unit, classification: ValueState.Success };
}

/* ------------------------------------------------------------------ types */

interface PiholeAuthResponse {
	session: { valid: boolean; sid: string | null; validity: number };
}

interface PiholeStatsSummary {
	queries: { total: number; blocked: number; percent_blocked: number; unique_domains: number };
	clients: { active: number; total: number };
}

interface PiholeHistoryEntry {
	timestamp: number;
	total: number;
	cached: number;
	blocked: number;
	forwarded: number;
}
