import { error, json } from '@sveltejs/kit';
import { getConfig } from '#lib/server/config';
import { errorMessage, logger } from '#lib/server/logger';

export async function GET() {
	try {
		return json(await getConfig());
	} catch (e) {
		const message = errorMessage(e);
		logger.error('CONFIG', `Error reading dashboard.yaml: ${message}`);
		error(500, message);
	}
}
