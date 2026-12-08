import * as env from '$app/env/private';
import { getDb } from './db';

/**
 * Plugin secrets. Each can be saved on the settings page (stored in SQLite) or set as an
 * environment variable of the same name; a saved value wins over the environment.
 */
export const SECRETS = {
	AIRTRAIL_TOKEN: {
		key: 'airtrail',
		plugin: 'AirTrail',
		label: 'API key',
		hint: 'Create one in your AirTrail profile settings.'
	},
	GITEA_TOKEN: {
		key: 'gitea',
		plugin: 'Gitea',
		label: 'Access token',
		hint: 'Settings → Applications → Generate new token, with read access to repositories.'
	},
	GOTIFY_CLIENT_TOKEN: {
		key: 'gotify',
		plugin: 'Gotify',
		label: 'Client token',
		hint: 'Clients → Create client. An app token can only send, not read messages.'
	},
	HOME_ASSISTANT_TOKEN: {
		key: 'homeassistant',
		plugin: 'Home Assistant',
		label: 'Long-lived access token',
		hint: 'Your profile → Security → Long-lived access tokens → Create token.'
	},
	KARAKEEP_API_KEY: {
		key: 'karakeep',
		plugin: 'Karakeep',
		label: 'API key',
		hint: 'User settings → API keys → New API key.'
	},
	N8N_API_KEY: {
		key: 'n8n',
		plugin: 'n8n',
		label: 'API key',
		hint: 'Settings → n8n API → Create an API key.'
	},
	PIHOLE_PASSWORD: {
		key: 'pihole',
		plugin: 'Pi-hole',
		label: 'Password',
		hint: 'Your web interface password, or an app password from Settings → Web interface / API.'
	},
	STATTY_API_KEY: {
		key: 'statty',
		plugin: 'Statty',
		label: 'API key',
		hint: 'Settings → API & MCP, with the status:read scope. Without one, only public monitors are shown.'
	}
} as const satisfies Record<string, { key: string; plugin: string; label: string; hint: string }>;

export type SecretName = keyof typeof SECRETS;
export type SecretSource = 'saved' | 'env' | 'unset';

/** Longest value accepted from the settings page; real tokens are far shorter. */
export const MAX_SECRET_LENGTH = 4096;

export function isSecretName(name: unknown): name is SecretName {
	return typeof name === 'string' && Object.hasOwn(SECRETS, name);
}

function savedValue(name: SecretName): string | undefined {
	const row = getDb().prepare('SELECT value FROM secrets WHERE name = ?').get(name) as
		{ value: string } | undefined;
	return row?.value;
}

/** The secret's value: saved on the settings page, else the environment variable. */
export function getSecret(name: SecretName): string | undefined {
	return savedValue(name) || env[name] || undefined;
}

/** Like `getSecret`, but throws a message that says where to set it. */
export function requireSecret(name: SecretName): string {
	const value = getSecret(name);
	if (!value) throw new Error(`${name} is not set (add it on the settings page)`);
	return value;
}

export function saveSecret(name: SecretName, value: string): void {
	getDb()
		.prepare(
			`INSERT INTO secrets (name, value, updated_at) VALUES (?, ?, ?)
			 ON CONFLICT (name) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
		)
		.run(name, value, Date.now());
}

export function deleteSecret(name: SecretName): void {
	getDb().prepare('DELETE FROM secrets WHERE name = ?').run(name);
}

export interface SecretStatus {
	name: SecretName;
	/** Key under `plugins` / `datasource` in dashboard.yaml. */
	key: string;
	plugin: string;
	label: string;
	hint: string;
	source: SecretSource;
	/** Set in the environment too (used again if the saved value is removed). */
	inEnv: boolean;
	updatedAt?: number;
}

/** What the settings page shows. Never includes the values themselves. */
export function listSecrets(): SecretStatus[] {
	const rows = getDb().prepare('SELECT name, updated_at FROM secrets').all() as {
		name: string;
		updated_at: number;
	}[];
	const saved = new Map(rows.map((row) => [row.name, row.updated_at]));

	return (Object.keys(SECRETS) as SecretName[]).map((name) => {
		const inEnv = !!env[name];
		return {
			name,
			...SECRETS[name],
			source: saved.has(name) ? 'saved' : inEnv ? 'env' : 'unset',
			inEnv,
			updatedAt: saved.get(name)
		};
	});
}
