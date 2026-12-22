import Database from 'better-sqlite3';
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as schema from './schema.ts';

export const dataDir = () => resolve(process.env.DATA_DIR || 'data');

let instance: BetterSQLite3Database<typeof schema> | undefined;

/** Opened lazily so that building the app never touches the database. */
export function db() {
	if (!instance) {
		mkdirSync(dataDir(), { recursive: true });
		const sqlite = new Database(join(dataDir(), 'cinnamon.db'));
		sqlite.pragma('journal_mode = WAL');
		sqlite.pragma('foreign_keys = ON');
		instance = drizzle(sqlite, { schema });
		migrate(instance, { migrationsFolder: resolve('drizzle') });
	}
	return instance;
}
