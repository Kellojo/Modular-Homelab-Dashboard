import { createWidgetEndpoint } from '#lib/server/endpoints';
import { getPluginConfig } from '#lib/server/config';
import { PluginClient } from '#lib/server/plugin-client';
import { getValueStateHIB, ValueState, type FillDataWidgetValue } from '#lib/types';
import type { UptimeKumaConfig, UptimeKumaHeartbeatResponse } from '../types';

const uptimeKuma = new PluginClient('uptimekuma', 'Uptime Kuma');

export const GET = createWidgetEndpoint(async (): Promise<FillDataWidgetValue> => {
	const { statusPage = 'default' } = await getPluginConfig<UptimeKumaConfig>('uptimekuma');
	const slug = encodeURIComponent(statusPage);
	const [{ uptimeList }, statusPageUrl] = await Promise.all([
		uptimeKuma.json<UptimeKumaHeartbeatResponse>(`/api/status-page/heartbeat/${slug}`),
		uptimeKuma.url(`/status/${slug}`)
	]);

	// Average uptime over all monitors on the status page.
	const uptimes = Object.values(uptimeList);
	const base = {
		unit: '%',
		min: 0,
		max: 100,
		url: statusPageUrl.toString()
	};
	if (uptimes.length === 0) {
		return {
			...base,
			value: 0,
			classification: ValueState.Unknown,
			displayValue: 'N/A',
			tooltip: `No monitors found on status page "${statusPage}"`
		};
	}

	const uptime = (uptimes.reduce((sum, value) => sum + value, 0) / uptimes.length) * 100;
	return {
		...base,
		value: uptime,
		classification: getValueStateHIB(uptime, { warning: 97, error: 75 }),
		displayValue: `${uptime.toFixed(1)}%`,
		tooltip: `Average uptime on status page "${statusPage}": ${uptime.toFixed(1)}%`
	};
});
