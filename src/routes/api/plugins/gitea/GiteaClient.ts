import { bearerAuth, PluginClient } from '#lib/server/plugin-client';

class GiteaClient extends PluginClient {
	/** For endpoints that work without a token. */
	private readonly anonymous = new PluginClient('gitea', 'Gitea');

	constructor() {
		super('gitea', 'Gitea', bearerAuth('GITEA_TOKEN', 'token'));
	}

	async getVersion(): Promise<string> {
		return (await this.anonymous.json<{ version: string }>('/api/v1/version')).version;
	}

	async getAllRunners(): Promise<GiteaRunner[]> {
		return (await this.json<{ runners: GiteaRunner[] }>('/api/v1/admin/actions/runners')).runners;
	}

	/** Number of repositories matching `search` (all repositories when empty). */
	async countRepos(search: string): Promise<number> {
		const response = await this.fetch('/api/v1/repos/search', {
			params: { q: search || undefined }
		});
		const { data } = (await response.json()) as { data: unknown[] };
		// The result is paginated, the header holds the total across all pages.
		const total = Number(response.headers.get('x-total-count'));
		return Number.isFinite(total) && total > 0 ? total : data.length;
	}

	/** Contributions per UTC day (`YYYY-MM-DD`). */
	async getUserHeatmap(username: string): Promise<Record<string, number>> {
		const entries = await this.json<{ timestamp: number; contributions: number }[]>(
			`/api/v1/users/${encodeURIComponent(username)}/heatmap`
		);

		const byDay: Record<string, number> = {};
		for (const { timestamp, contributions } of entries) {
			const day = new Date(timestamp * 1000).toISOString().slice(0, 10);
			byDay[day] = (byDay[day] ?? 0) + contributions;
		}
		return byDay;
	}
}

export const gitea = new GiteaClient();

export interface GiteaRunner {
	id: number;
	name: string;
	status: string;
	busy: boolean;
	ephemeral: boolean;
	labels: { id: number; name: string; type: string }[];
}
