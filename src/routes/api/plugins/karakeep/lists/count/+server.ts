import { createCountEndpoint, karakeep } from '../../KarakeepApiClient';

export const GET = createCountEndpoint(() => karakeep.getAllLists(), 'list');
