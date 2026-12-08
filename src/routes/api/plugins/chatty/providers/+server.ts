import { createCountEndpoint } from '../ChattyClient';

export const GET = createCountEndpoint((stats) => stats.providers, {
	unit: 'Providers',
	singular: 'provider',
	tooltip: 'Configured LLM providers'
});
