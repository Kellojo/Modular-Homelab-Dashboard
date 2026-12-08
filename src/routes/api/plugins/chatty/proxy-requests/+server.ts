import { createCountEndpoint } from '../ChattyClient';

export const GET = createCountEndpoint((stats) => stats.proxyRequests, {
	unit: 'Requests',
	singular: 'request',
	tooltip: 'Total proxy requests',
	informational: true
});
