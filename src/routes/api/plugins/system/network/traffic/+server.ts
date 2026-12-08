import { createWidgetEndpoint } from '#lib/server/endpoints';
import { networkTotal } from '../../helpers';

export const GET = createWidgetEndpoint(() => networkTotal('tx_sec', '/s'));
