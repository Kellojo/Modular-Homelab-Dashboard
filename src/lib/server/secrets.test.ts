import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';

const env = vi.hoisted(() => ({
	DATA_DIR: '',
	AIRTRAIL_TOKEN: undefined,
	GITEA_TOKEN: 'from-env' as string | undefined,
	GOTIFY_CLIENT_TOKEN: undefined,
	HOME_ASSISTANT_TOKEN: undefined,
	KARAKEEP_API_KEY: undefined,
	N8N_API_KEY: undefined,
	PIHOLE_PASSWORD: undefined,
	STATTY_API_KEY: undefined as string | undefined
}));
vi.mock('$app/env/private', () => env);
env.DATA_DIR = mkdtempSync(join(tmpdir(), 'dashboard-secrets-'));

const { closeDb } = await import('./db');
const secrets = await import('./secrets');

afterEach(() => {
	for (const { name } of secrets.listSecrets()) secrets.deleteSecret(name);
});
afterAll(() => {
	closeDb();
	rmSync(env.DATA_DIR, { recursive: true, force: true });
});

const status = (name: string) => secrets.listSecrets().find((s) => s.name === name)!;

describe('secrets', () => {
	it('falls back to the environment variable', () => {
		expect(secrets.getSecret('GITEA_TOKEN')).toBe('from-env');
		expect(status('GITEA_TOKEN')).toMatchObject({ source: 'env', inEnv: true });
		expect(secrets.getSecret('STATTY_API_KEY')).toBeUndefined();
		expect(status('STATTY_API_KEY').source).toBe('unset');
	});

	it('prefers a saved value and survives a reopen', () => {
		secrets.saveSecret('GITEA_TOKEN', 'saved');
		secrets.saveSecret('GITEA_TOKEN', 'saved-again');
		closeDb();
		expect(secrets.getSecret('GITEA_TOKEN')).toBe('saved-again');
		expect(status('GITEA_TOKEN')).toMatchObject({ source: 'saved', inEnv: true });
	});

	it('uses the environment again after removing the saved value', () => {
		secrets.saveSecret('GITEA_TOKEN', 'saved');
		secrets.deleteSecret('GITEA_TOKEN');
		expect(secrets.getSecret('GITEA_TOKEN')).toBe('from-env');
	});

	it('never lists values', () => {
		secrets.saveSecret('STATTY_API_KEY', 'sty_secret');
		expect(JSON.stringify(secrets.listSecrets())).not.toContain('sty_secret');
	});

	it('only accepts known names and says where to set a missing one', () => {
		expect(secrets.isSecretName('STATTY_API_KEY')).toBe(true);
		expect(secrets.isSecretName('PATH')).toBe(false);
		expect(secrets.isSecretName('toString')).toBe(false);
		expect(() => secrets.requireSecret('STATTY_API_KEY')).toThrow(/settings page/);
	});
});
