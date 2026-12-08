import type { DataWidgetResponse, WidgetValue } from '#lib/types';

/**
 * Polls a widget's data endpoint. Pauses while the tab is hidden and refreshes as soon as
 * it becomes visible again. Call `start()` from an effect; it returns the cleanup.
 */
export class WidgetData<T extends WidgetValue = WidgetValue> {
	data = $state<DataWidgetResponse<T> | null>(null);
	error = $state<string | null>(null);
	/** When the data last loaded successfully (ms since epoch). */
	updatedAt = $state<number | null>(null);
	loading = $derived(this.data === null && this.error === null);

	constructor(
		private readonly url: string,
		private readonly intervalMs = 10_000
	) {}

	start(): () => void {
		let timer: ReturnType<typeof setTimeout> | undefined;
		let controller: AbortController | undefined;

		const tick = async () => {
			clearTimeout(timer);
			if (!document.hidden || this.data === null)
				await this.load((controller = new AbortController()));
			timer = setTimeout(tick, this.intervalMs);
		};

		const onVisibilityChange = () => {
			if (!document.hidden) tick();
		};

		tick();
		document.addEventListener('visibilitychange', onVisibilityChange);
		return () => {
			clearTimeout(timer);
			controller?.abort();
			document.removeEventListener('visibilitychange', onVisibilityChange);
		};
	}

	private async load(controller: AbortController) {
		try {
			const response = await fetch(this.url, { signal: controller.signal });
			const body = await response.json().catch(() => null);
			if (!response.ok) throw new Error(body?.error ?? `Request failed (${response.status})`);
			this.data = body as DataWidgetResponse<T>;
			this.updatedAt = Date.now();
			this.error = null;
		} catch (error) {
			if (controller.signal.aborted) return;
			this.error = error instanceof Error ? error.message : String(error);
		}
	}
}
