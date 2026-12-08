// Date helpers shared by plugins that aggregate upstream events per day.

/** Midnight (local time) `days` days ago. */
export function daysAgo(days: number): Date {
	const date = new Date();
	date.setDate(date.getDate() - days);
	date.setHours(0, 0, 0, 0);
	return date;
}

/** Start of the window given by the `since` datafilter (in days, default 14). */
export function sinceFromUrl(url: URL, defaultDays = 14): { since: Date; days: number } {
	const days = Number(url.searchParams.get('since')) || defaultDays;
	return { since: daysAgo(days), days };
}

/** Groups items by their UTC day (`YYYY-MM-DD`), oldest day first. */
export function groupByDay<T>(items: T[], dateOf: (item: T) => string | Date): [string, T[]][] {
	const byDay = new Map<string, T[]>();
	for (const item of items) {
		const day = new Date(dateOf(item)).toISOString().slice(0, 10);
		const group = byDay.get(day);
		if (group) group.push(item);
		else byDay.set(day, [item]);
	}
	return [...byDay].sort(([a], [b]) => a.localeCompare(b));
}
