import { createQueryHistoryEndpoint } from '../PiholeClient';

export const GET = createQueryHistoryEndpoint('total', 'DNS queries');
