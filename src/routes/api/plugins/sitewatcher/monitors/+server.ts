import { createWidgetEndpoint } from '#lib/server/endpoints';
import type { ListDataWidgetValue } from '#lib/types';
import { sitewatcher, stateDetails } from '../SiteWatcherClient';

export const GET = createWidgetEndpoint(async (): Promise<ListDataWidgetValue> => {
	const { data, url } = await sitewatcher.getPage();
	return {
		url,
		displayValue: `${data.domains.length} sites`,
		emptyHint: 'No sites on this public status page',
		items: data.domains.map((domain) => {
			const { label, classification } = stateDetails(domain.current_state);
			return {
				displayValue: domain.domain,
				value: label,
				unit: '',
				classification,
				tooltip: label
			};
		})
	};
});
