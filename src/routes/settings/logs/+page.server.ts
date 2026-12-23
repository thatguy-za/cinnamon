import { and, desc, eq, lt } from 'drizzle-orm';
import { requireAdmin } from '#lib/server/auth.ts';
import { db } from '#lib/server/db.ts';
import { events, LOG_KINDS, users } from '#lib/server/schema.ts';
import type { PageServerLoad } from './$types';

const PAGE = 100;

export const load: PageServerLoad = ({ locals, url }) => {
	requireAdmin(locals);
	const asked = url.searchParams.get('show');
	const kind = LOG_KINDS.find((k) => k === asked);
	// "error" means everything that failed, whatever it was part of.
	const where = kind === 'error' ? eq(events.level, 'error') : kind ? eq(events.kind, kind) : undefined;
	const before = Number(url.searchParams.get('before')) || 0;
	const rows = db()
		.select({
			id: events.id,
			at: events.at,
			kind: events.kind,
			level: events.level,
			message: events.message,
			detail: events.detail,
			name: users.name
		})
		.from(events)
		.leftJoin(users, eq(users.id, events.userId))
		.where(and(where, before ? lt(events.id, before) : undefined))
		.orderBy(desc(events.id))
		.limit(PAGE + 1)
		.all();
	return { show: kind ?? '', entries: rows.slice(0, PAGE), older: rows.length > PAGE ? rows[PAGE - 1].id : 0 };
};
