import type { RequestEvent } from '@sveltejs/kit';
import { describe, expect, it, vi } from 'vitest';
import { ValueState, type DataWidgetResponse, type TextDataWidgetValue } from '#lib/types';

vi.mock('./config', () => ({
	getConfig: async () => ({ config: { historyLength: 2 } })
}));

const { createWidgetEndpoint } = await import('./endpoints');

async function call(handler: ReturnType<typeof createWidgetEndpoint>, url: string) {
	const response = await handler({ url: new URL(url) } as RequestEvent);
	return {
		status: response.status,
		body: (await response.json()) as DataWidgetResponse<TextDataWidgetValue>
	};
}

describe('createWidgetEndpoint', () => {
	it('keeps a separate history per filter and caps it at historyLength', async () => {
		vi.useFakeTimers();
		let n = 0;
		const handler = createWidgetEndpoint(async () => ({
			displayValue: String(++n),
			classification: ValueState.Success
		}));

		for (let i = 0; i < 3; i++) {
			await call(handler, 'http://x/api/plugins/test?volume=a&addToHistory=true');
			vi.advanceTimersByTime(1000);
		}
		const a = await call(handler, 'http://x/api/plugins/test?volume=a');
		const b = await call(handler, 'http://x/api/plugins/test?volume=b');
		vi.useRealTimers();

		expect(a.body.history.map((p) => p.value.displayValue)).toEqual(['2', '3']);
		expect(b.body.history).toEqual([]);
	});

	it('turns thrown errors into a 500 with the message', async () => {
		const handler = createWidgetEndpoint(async () => {
			throw new Error('upstream down');
		});
		const { status, body } = await call(handler, 'http://x/api/plugins/broken');
		expect(status).toBe(500);
		expect(body).toEqual({ error: 'upstream down' });
	});
});
