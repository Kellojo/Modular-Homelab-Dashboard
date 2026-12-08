import { createCountEndpoint } from '../ChattyClient';

export const GET = createCountEndpoint((stats) => stats.customMappings, {
	unit: 'Mappings',
	singular: 'mapping',
	tooltip: 'Custom model mappings',
	informational: true
});
