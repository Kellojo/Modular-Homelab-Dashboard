import { createWidgetEndpoint } from '#lib/server/endpoints';
import { pihole, widgetValue } from '../../PiholeClient';

export const GET = createWidgetEndpoint(async () => {
	const [stats, url] = await Promise.all([pihole.getStatsSummary(), pihole.getAdminUrl()]);
	const percent = stats.queries.percent_blocked;
	return {
		...widgetValue(
			percent,
			`${percent.toFixed(2)}%`,
			`Blocked DNS queries: ${percent.toFixed(1)}%`,
			'%'
		),
		url
	};
});
