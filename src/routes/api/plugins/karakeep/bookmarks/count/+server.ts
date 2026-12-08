import { createCountEndpoint, karakeep } from '../../KarakeepApiClient';

export const GET = createCountEndpoint(() => karakeep.getAllBookmarks(), 'bookmark');
