import { createCountEndpoint, gotify } from '../../GotifyClient';

export const GET = createCountEndpoint(() => gotify.getAllApplications(), {
	unit: 'Apps',
	singular: 'application'
});
