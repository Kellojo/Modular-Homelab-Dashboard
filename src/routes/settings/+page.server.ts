import { fail } from '@sveltejs/kit';
import { DISABLE_SETTINGS } from '$app/env/private';
import { getConfig } from '#lib/server/config';
import { logger } from '#lib/server/logger';
import {
	deleteSecret,
	isSecretName,
	listSecrets,
	MAX_SECRET_LENGTH,
	saveSecret
} from '#lib/server/secrets';
import type { Actions, PageServerLoad } from './$types';

const readOnly = () => DISABLE_SETTINGS === 'true';

/** Plugins the dashboard uses: configured under `plugins` or the source of a widget. */
async function usedPlugins(): Promise<Set<string>> {
	try {
		const { plugins, widgets } = await getConfig();
		return new Set([...Object.keys(plugins), ...widgets.map((w) => w.datasource ?? '')]);
	} catch {
		return new Set(); // a broken dashboard.yaml must not lock you out of the settings
	}
}

export const load: PageServerLoad = async () => {
	const used = await usedPlugins();
	const secrets = listSecrets().map((secret) => ({ ...secret, used: used.has(secret.key) }));
	return {
		used: secrets.filter((secret) => secret.used),
		other: secrets.filter((secret) => !secret.used),
		readOnly: readOnly()
	};
};

/** Validates the posted secret name; the value is only needed when saving. */
async function readForm(request: Request) {
	if (readOnly())
		return { error: fail(403, { message: 'Settings are read-only (DISABLE_SETTINGS)' }) };
	const form = await request.formData();
	const name = form.get('name');
	if (!isSecretName(name)) return { error: fail(400, { message: 'Unknown setting' }) };
	return { name, value: form.get('value') };
}

// SvelteKit rejects cross-site form posts, so these can only be sent from this page.
export const actions: Actions = {
	save: async ({ request }) => {
		const { error, name, value } = await readForm(request);
		if (error) return error;

		const trimmed = typeof value === 'string' ? value.trim() : '';
		if (!trimmed) return fail(400, { name, message: 'Enter a value to save' });
		if (trimmed.length > MAX_SECRET_LENGTH)
			return fail(400, { name, message: 'That value is too long' });

		saveSecret(name, trimmed);
		logger.info('SETTINGS', `Saved ${name}`);
		return { name, saved: true };
	},

	remove: async ({ request }) => {
		const { error, name } = await readForm(request);
		if (error) return error;

		deleteSecret(name);
		logger.info('SETTINGS', `Removed the saved ${name}`);
		return { name, removed: true };
	}
};
