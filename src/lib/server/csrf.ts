const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
/** Content types a cross-site page can send without a CORS preflight. */
const SIMPLE_TYPES = ['application/x-www-form-urlencoded', 'multipart/form-data', 'text/plain'];

/**
 * Replaces SvelteKit's origin check, which compares against `ORIGIN` and otherwise assumes
 * https: on a homelab reached over plain http (by IP or hostname) it rejects every form.
 *
 * A request is cross-site when the browser says so (`Sec-Fetch-Site`) or when its `Origin`
 * names a different host than the one it was sent to (directly or via a reverse proxy).
 * Requests without either header don't come from a browser page, so CSRF doesn't apply.
 */
export function isCrossSiteRequest(request: Request): boolean {
	if (!MUTATING.has(request.method)) return false;
	const type = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() ?? '';
	if (type && !SIMPLE_TYPES.includes(type)) return false; // needs a preflight, which we never allow

	const site = request.headers.get('sec-fetch-site');
	if (site) return site !== 'same-origin' && site !== 'none';

	const origin = request.headers.get('origin');
	if (!origin) return false;
	let originHost: string;
	try {
		originHost = new URL(origin).host;
	} catch {
		return true; // "null" (sandboxed frames, some redirects) or garbage
	}
	const hosts = [request.headers.get('host'), request.headers.get('x-forwarded-host')]
		.flatMap((value) => value?.split(',') ?? [])
		.map((value) => value.trim().toLowerCase());
	return !hosts.includes(originHost.toLowerCase());
}
