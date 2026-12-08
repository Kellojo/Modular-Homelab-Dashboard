import { createCountEndpoint } from '../ChattyClient';

export const GET = createCountEndpoint((stats) => stats.overallModels, {
	unit: 'Models',
	singular: 'model',
	tooltip: 'Overall models available'
});
