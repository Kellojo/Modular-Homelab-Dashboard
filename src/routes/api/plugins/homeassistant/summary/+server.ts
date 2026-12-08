import { createWidgetEndpoint } from '#lib/server/endpoints';
import { ValueState, type TextDataWidgetValue } from '#lib/types';
import { homeAssistant } from '../HomeAssistantApiClient';

export const GET = createWidgetEndpoint(async (): Promise<TextDataWidgetValue> => {
	const [states, devices, url] = await Promise.all([
		homeAssistant.getAllStates(),
		homeAssistant.getAllDevices(),
		homeAssistant.getBaseUrl()
	]);

	return {
		displayValue: `${devices.length} Devices, ${states.length} Entities`,
		classification: ValueState.Success,
		url: url ?? undefined
	};
});
