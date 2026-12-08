import { getPluginConfig } from './config';
import { requireSecret, type SecretName } from './secrets';

/** Upstream requests give up after this long, so one dead service can't stall a refresh. */
const REQUEST_TIMEOUT_MS = 10_000;

type HeaderProvider = () => HeadersInit | Promise<HeadersInit>;

export class HttpError extends Error {
	constructor(
		readonly status: number,
		message: string
	) {
		super(message);
	}
}

/** `Authorization: Bearer <token>` from a secret (settings page or environment). */
export function bearerAuth(name: SecretName, scheme = 'Bearer'): HeaderProvider {
	return () => ({ Authorization: `${scheme} ${requireSecret(name)}` });
}

/**
 * HTTP client for a plugin's upstream service: resolves paths against `plugins.<name>.url`
 * from dashboard.yaml, adds auth headers and turns non-2xx responses into errors.
 */
export class PluginClient {
	constructor(
		/** Key under `plugins` in dashboard.yaml, e.g. `gitea`. */
		readonly plugin: string,
		/** Display name used in error messages, e.g. `Gitea`. */
		readonly name: string,
		private readonly headers?: HeaderProvider
	) {}

	/** The configured base URL, or null when the plugin isn't configured. */
	async getBaseUrl(): Promise<string | null> {
		const { url } = await getPluginConfig(this.plugin);
		return url || null;
	}

	/** Absolute URL of `path` on the upstream service. */
	async url(path: string, params?: Record<string, string | number | boolean | undefined>) {
		const base = await this.getBaseUrl();
		if (!base) throw new Error(`${this.name} URL is not configured (plugins.${this.plugin}.url)`);

		const url = new URL(path, base);
		for (const [key, value] of Object.entries(params ?? {})) {
			if (value !== undefined) url.searchParams.set(key, String(value));
		}
		return url;
	}

	async fetch(
		path: string,
		init: RequestInit & { params?: Parameters<PluginClient['url']>[1] } = {}
	): Promise<Response> {
		const { params, ...requestInit } = init;
		const headers = new Headers(this.headers ? await this.headers() : undefined);
		new Headers(requestInit.headers).forEach((value, key) => headers.set(key, value));

		const response = await fetch(await this.url(path, params), {
			signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
			...requestInit,
			headers
		});
		if (!response.ok) {
			const reason =
				response.status === 401 || response.status === 403
					? 'unauthorized, check the configured credentials'
					: `${response.status} ${response.statusText}`;
			throw new HttpError(response.status, `${this.name} request to ${path} failed: ${reason}`);
		}
		return response;
	}

	async json<T>(path: string, init?: Parameters<PluginClient['fetch']>[1]): Promise<T> {
		const response = await this.fetch(path, init);
		return (await response.json()) as T;
	}
}

/** Collects every page of a cursor-paginated API. */
export async function fetchAllPages<T>(
	fetchPage: (cursor: string | number | null) => Promise<{
		cursor: string | number | null | undefined;
		results: T[];
	}>
): Promise<T[]> {
	const results: T[] = [];
	let cursor: string | number | null = null;
	do {
		const page = await fetchPage(cursor);
		results.push(...page.results);
		cursor = page.cursor ?? null;
	} while (cursor);
	return results;
}
