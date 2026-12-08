import { createQueryHistoryEndpoint } from '../PiholeClient';

export const GET = createQueryHistoryEndpoint('cached', 'Cached DNS queries');
