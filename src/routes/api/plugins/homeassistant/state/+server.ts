import { formatFloat } from '#lib/format';
import { createWidgetEndpoint } from '#lib/server/endpoints';
import { ValueState, type FillDataWidgetValue } from '#lib/types';
import { homeAssistant } from '../HomeAssistantApiClient';

export const GET = createWidgetEndpoint(async (requestUrl): Promise<FillDataWidgetValue> => {
	const entityId = requestUrl.searchParams.get('entity_id');
	if (!entityId) throw new Error('datafilters.entity_id is required for this endpoint');

	const [state, area, url] = await Promise.all([
		homeAssistant.getState(entityId),
		homeAssistant.getAreaOfEntity(entityId),
		homeAssistant.getBaseUrl()
	]);

	const unit = state.attributes.unit_of_measurement ?? '';
	const value = formatState(state.state, unit, state.attributes.device_class ?? '');
	const displayValue = unit ? `${value} ${unit}` : value;

	return {
		value,
		classification: ValueState.Success,
		unit,
		displayValue,
		url: url ?? undefined,
		tooltip: [
			displayValue,
			`Entity: ${state.attributes.friendly_name ?? state.entity_id}`,
			`ID: ${state.entity_id}`,
			`Area: ${area ?? 'N/A'}`
		].join('\n')
	};
});

function formatState(state: string, unit: string, deviceClass: string): string {
	if (deviceClass === 'timestamp') return new Date(state).toLocaleString();

	const number = parseFloat(state);
	if (isNaN(number)) return state;
	if (unit === '%') return formatFloat(number, 0);
	if (unit === '°C' || unit === '°F') return formatFloat(number, 1);
	return formatFloat(number);
}
