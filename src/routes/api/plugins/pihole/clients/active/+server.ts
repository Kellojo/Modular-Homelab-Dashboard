import { formatInteger } from '#lib/format';
import { createWidgetEndpoint } from '#lib/server/endpoints';
import { pihole, widgetValue } from '../../PiholeClient';

export const GET = createWidgetEndpoint(async () => {
	const [stats, url] = await Promise.all([pihole.getStatsSummary(), pihole.getAdminUrl()]);
	const active = formatInteger(stats.clients.active);
	return { ...widgetValue(stats.clients.active, active, `Active clients: ${active}`), url };
});
