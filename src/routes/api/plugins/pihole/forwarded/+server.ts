import { createQueryHistoryEndpoint } from '../PiholeClient';

export const GET = createQueryHistoryEndpoint('forwarded', 'Forwarded DNS queries');
