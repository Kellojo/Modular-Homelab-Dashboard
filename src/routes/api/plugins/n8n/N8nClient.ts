import { PluginClient } from '#lib/server/plugin-client';
import { requireSecret } from '#lib/server/secrets';

class N8nClient extends PluginClient {
	constructor() {
		super('n8n', 'n8n', () => ({ 'X-N8N-API-KEY': requireSecret('N8N_API_KEY') }));
	}

	/** Executions started since the given date, newest first. */
	async getExecutionsSince(since: Date): Promise<N8nExecution[]> {
		const executions: N8nExecution[] = [];
		let cursor: string | undefined;
		do {
			const page = await this.json<{ data: N8nExecution[]; nextCursor: string | null }>(
				'api/v1/executions',
				{ params: { cursor } }
			);
			const recent = page.data.filter((execution) => new Date(execution.startedAt) >= since);
			executions.push(...recent);
			// Pages are ordered newest first, so an older execution means we're done.
			if (recent.length < page.data.length) break;
			cursor = page.nextCursor ?? undefined;
		} while (cursor);
		return executions;
	}
}

export const n8n = new N8nClient();

export interface N8nExecution {
	id: string;
	finished: boolean;
	mode: string;
	retryOf: string | null;
	retrySuccessId: string | null;
	status: N8nExecutionStatus;
	startedAt: string;
	stoppedAt: string;
	workflowId: string;
	waitTill: string | null;
}

export type N8nExecutionStatus = 'success' | 'error' | 'running' | 'waiting' | 'canceled';
