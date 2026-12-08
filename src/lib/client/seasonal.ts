/** Seasonal decorations: snow in December and January. Returns the cleanup. */
export async function applySeasonalEvents(now = new Date()): Promise<() => void> {
	const month = now.getMonth() + 1;
	const isWinter = month === 12 || month === 1;
	if (!isWinter || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

	const { LetItGo } = await import('let-it-go');
	const snow = new LetItGo({ root: document.body, number: Math.round(window.innerWidth * 0.2) });
	return () => snow.clear();
}
