import { createCountEndpoint } from '../ChattyClient';

export const GET = createCountEndpoint((stats) => stats.conversations, {
	unit: 'Conversations',
	singular: 'conversation',
	tooltip: 'Total conversations'
});
