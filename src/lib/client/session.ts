// When the dashboard sits behind an auth proxy (Authelia, Pocket ID, ...), an expired session
// makes the data requests fail silently. Reload the page instead so the proxy can log in again.

const CHECK_INTERVAL_MS = 60_000;

async function isSessionValid(): Promise<boolean> {
	try {
		// `manual` exposes a redirect to the login page as an opaque response instead of following it.
		const response = await fetch('/api/health', { redirect: 'manual', cache: 'no-store' });
		return response.ok;
	} catch {
		// Offline or server restarting: not a session problem.
		return true;
	}
}

async function check() {
	if (document.hidden) return;
	if (!(await isSessionValid())) window.location.reload();
}

/** Starts monitoring; returns the cleanup. */
export function monitorSessionValidity(): () => void {
	const interval = setInterval(check, CHECK_INTERVAL_MS);
	document.addEventListener('visibilitychange', check);
	return () => {
		clearInterval(interval);
		document.removeEventListener('visibilitychange', check);
	};
}
