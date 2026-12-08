import type { PluginConfig } from '#lib/types';

export interface UptimeKumaConfig extends PluginConfig {
	/** Slug of the status page whose monitors are averaged, defaults to `default`. */
	statusPage?: string;
}

export interface UptimeKumaHeartbeatResponse {
	heartbeatList: Record<string, unknown[]>;
	/** Uptime (0-1) per `<monitorId>_<hours>` key. */
	uptimeList: Record<string, number>;
}
