import * as si from 'systeminformation';
import { createWidgetEndpoint } from '#lib/server/endpoints';
import { usageValue } from '../helpers';

export const GET = createWidgetEndpoint(async () => {
	const { used, total } = await si.mem();
	return usageValue(used, total);
});
