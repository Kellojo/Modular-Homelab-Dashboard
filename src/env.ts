import { defineEnvVars } from '@sveltejs/kit/env';

/**
 * All optional: a plugin only needs its secret when one of its widgets is configured, and
 * secrets can also be saved on the settings page instead (a saved value wins).
 */
const optional = { schema: (value: string | undefined) => value || undefined } as const;

// Plugin secrets, read on the server only via `$app/env/private`.
export const variables = defineEnvVars({
	AIRTRAIL_TOKEN: { ...optional, description: 'AirTrail API key (Bearer token).' },
	GITEA_TOKEN: { ...optional, description: 'Gitea access token.' },
	GOTIFY_CLIENT_TOKEN: { ...optional, description: 'Gotify client token.' },
	HOME_ASSISTANT_TOKEN: { ...optional, description: 'Home Assistant long-lived access token.' },
	KARAKEEP_API_KEY: { ...optional, description: 'Karakeep API key.' },
	N8N_API_KEY: { ...optional, description: 'n8n API key.' },
	STATTY_API_KEY: {
		...optional,
		description: 'Statty API key (scope status:read); without one only public monitors are visible.'
	},
	PIHOLE_PASSWORD: { ...optional, description: 'Pi-hole web interface / app password.' },

	DATA_DIR: {
		...optional,
		description: 'Directory for the SQLite database with saved settings (default ./data).'
	},
	DISABLE_SETTINGS: {
		...optional,
		description: 'Set to true to make the settings page read-only, e.g. on a shared dashboard.'
	}
});
