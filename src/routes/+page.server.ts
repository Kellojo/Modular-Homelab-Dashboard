import { error } from '@sveltejs/kit';
import { getConfig } from '#lib/server/config';
import { errorMessage, logger } from '#lib/server/logger';
import { groupIntoSections } from '#lib/sections';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	try {
		const { config, widgets } = await getConfig();
		// Only what the page renders: plugin settings stay on the server.
		return { settings: config, sections: groupIntoSections(widgets) };
	} catch (e) {
		logger.error('CONFIG', errorMessage(e));
		error(500, errorMessage(e));
	}
};
