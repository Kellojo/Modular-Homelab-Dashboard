import { createCountEndpoint, gotify } from '../../GotifyClient';

export const GET = createCountEndpoint(() => gotify.getAllClients(), {
	unit: 'Clients',
	singular: 'client'
});
