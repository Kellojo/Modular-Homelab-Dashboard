import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import yaml from 'yaml';
import type { DashboardConfig, DashboardSettings, PluginConfig, WidgetConfig } from '#lib/types';

export const CONFIG_PATH = path.resolve(process.cwd(), 'dashboard.yaml');

const DEFAULT_SETTINGS: DashboardSettings = {
	historyLength: 120,
	refreshCron: '*/5 * * * *',
	disableSeasonalEvents: false,
	disableSessionExpirationCheck: false,
	showClock: true
};

let cache: { mtime: number; config: DashboardConfig } | null = null;

/** Reads and normalizes `dashboard.yaml`, re-reading only when the file changed. */
export async function getConfig(): Promise<DashboardConfig> {
	let mtime: number;
	try {
		mtime = (await stat(CONFIG_PATH)).mtimeMs;
	} catch {
		throw new Error(`Could not find the dashboard configuration at ${CONFIG_PATH}.`);
	}
	if (cache?.mtime === mtime) return cache.config;

	let raw: Partial<DashboardConfig> | null;
	try {
		raw = yaml.parse(await readFile(CONFIG_PATH, 'utf8'));
	} catch (e) {
		const reason = e instanceof Error ? e.message : String(e);
		throw new Error(`Failed to parse dashboard.yaml, please check its syntax. ${reason}`, {
			cause: e
		});
	}

	const config = normalizeConfig(raw ?? {});
	cache = { mtime, config };
	return config;
}

export function normalizeConfig(raw: Partial<DashboardConfig>): DashboardConfig {
	const settings = { ...DEFAULT_SETTINGS };
	for (const [key, value] of Object.entries(raw.config ?? {})) {
		// Skip nulls (an empty key in YAML) so they fall back to the default.
		if (value !== null && value !== undefined) Object.assign(settings, { [key]: value });
	}

	return {
		config: settings,
		plugins: raw.plugins ?? {},
		widgets: (raw.widgets ?? []).filter((w): w is WidgetConfig => !!w && typeof w === 'object')
	};
}

/** The `plugins.<name>` section of the config, or an empty object. */
export async function getPluginConfig<T extends PluginConfig = PluginConfig>(
	plugin: string
): Promise<T> {
	const config = await getConfig();
	return (config.plugins[plugin] ?? {}) as T;
}
