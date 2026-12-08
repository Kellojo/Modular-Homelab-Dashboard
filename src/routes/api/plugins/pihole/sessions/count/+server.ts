import { formatInteger } from '#lib/format';
import { createWidgetEndpoint } from '#lib/server/endpoints';
import { pihole, widgetValue } from '../../PiholeClient';

export const GET = createWidgetEndpoint(async () => {
	const [count, url] = await Promise.all([pihole.getSessionCount(), pihole.getAdminUrl()]);
	const display = formatInteger(count);
	return { ...widgetValue(count, display, `Active API sessions: ${display}`), url };
});
