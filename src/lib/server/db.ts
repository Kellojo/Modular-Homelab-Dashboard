import { chmodSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { DATA_DIR } from '$app/env/private';

let db: DatabaseSync | undefined;

/** Where the database lives: `DATA_DIR` (default `./data`) / dashboard.db. */
export function databasePath(): string {
	return join(resolve(DATA_DIR ?? 'data'), 'dashboard.db');
}

/** The dashboard's SQLite database, created and migrated on first use. */
export function getDb(): DatabaseSync {
	if (db) return db;

	const path = databasePath();
	mkdirSync(resolve(path, '..'), { recursive: true });
	db = new DatabaseSync(path);
	// It holds API keys: keep it private to the user running the dashboard (no-op on Windows).
	try {
		chmodSync(path, 0o600);
	} catch {
		// Not fatal, e.g. on file systems without POSIX permissions.
	}

	db.exec(`
		PRAGMA journal_mode = WAL;
		CREATE TABLE IF NOT EXISTS secrets (
			name TEXT PRIMARY KEY,
			value TEXT NOT NULL,
			updated_at INTEGER NOT NULL
		);
	`);
	return db;
}

/** Closes the database; the next `getDb()` reopens it (used by tests). */
export function closeDb(): void {
	db?.close();
	db = undefined;
}
