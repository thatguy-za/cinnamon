import { lt } from 'drizzle-orm';
import { db } from './db.ts';
import { events, type LogKind } from './schema.ts';

const KEEP_DAYS = 90;
const MAX_DETAIL = 50_000;

// Keys and tokens can turn up in other people's error messages.
const scrub = (text: string) =>
	text
		.replace(/sk-[\w*-]+/g, '[key]')
		.replace(/(bot)?\d{6,}:[\w-]{30,}/g, '[bot token]');

let purged = 0;

/** Records something for the admin's log. It never throws: logging must not break what it describes. */
export function log(
	kind: LogKind,
	message: string,
	{ userId, detail, level }: { userId?: number; detail?: unknown; level?: 'info' | 'error' } = {}
) {
	try {
		if (Date.now() - purged > 86_400_000) {
			purged = Date.now();
			db().delete(events).where(lt(events.at, new Date(Date.now() - KEEP_DAYS * 86_400_000))).run();
		}
		const text = typeof detail === 'string' ? detail : detail ? JSON.stringify(detail, null, 2) : '';
		db()
			.insert(events)
			.values({
				kind,
				level: level ?? 'info',
				message: scrub(message).slice(0, 500),
				detail: text ? scrub(text).slice(0, MAX_DETAIL) : '',
				userId: userId ?? null
			})
			.run();
	} catch (error) {
		console.error('Could not write to the log:', (error as Error).message);
	}
}

export const reason = (error: unknown) => (error instanceof Error ? error.message : String(error));
