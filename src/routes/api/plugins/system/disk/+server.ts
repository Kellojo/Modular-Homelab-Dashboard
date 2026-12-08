import * as si from 'systeminformation';
import { createWidgetEndpoint } from '#lib/server/endpoints';
import { usageValue } from '../helpers';

export const GET = createWidgetEndpoint(async (requestUrl) => {
	// Optional comma separated list of mount points, e.g. "/,/mnt/data".
	const volumes = requestUrl.searchParams
		.get('volume')
		?.split(',')
		.map((volume) => volume.trim())
		.filter(Boolean);

	const disks = (await si.fsSize()).filter((fs) => !volumes?.length || volumes.includes(fs.mount));
	const used = disks.reduce((sum, fs) => sum + fs.used, 0);
	const size = disks.reduce((sum, fs) => sum + fs.size, 0);
	return usageValue(used, size);
});
