import { formatInteger } from '#lib/format';
import { createQueryHistoryEndpoint } from '../PiholeClient';

export const GET = createQueryHistoryEndpoint(
	'blocked',
	'Blocked DNS queries',
	(blocked, history) =>
		`${formatInteger(blocked)} / ${formatInteger(history.reduce((sum, entry) => sum + entry.total, 0))}`
);
