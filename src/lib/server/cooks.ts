import { error, fail } from '@sveltejs/kit';
import { and, desc, eq, isNotNull } from 'drizzle-orm';
import { db } from './db.ts';
import { cookLogs, recipes, users } from './schema.ts';

const newestFirst = [desc(cookLogs.cookedOn), desc(cookLogs.id)];

const entry = {
	id: cookLogs.id,
	recipeId: cookLogs.recipeId,
	userId: cookLogs.userId,
	name: users.name,
	cookedOn: cookLogs.cookedOn,
	rating: cookLogs.rating,
	note: cookLogs.note
};

const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

/** Each person's most recent rating of each recipe, averaged across the household. */
export function ratings() {
	const rows = db()
		.select({ recipeId: cookLogs.recipeId, userId: cookLogs.userId, rating: cookLogs.rating })
		.from(cookLogs)
		.where(isNotNull(cookLogs.rating))
		.orderBy(...newestFirst)
		.all();
	const latest = new Map<number, Map<number, number>>();
	for (const row of rows) {
		const people = latest.get(row.recipeId) ?? new Map<number, number>();
		if (!people.has(row.userId)) people.set(row.userId, row.rating!);
		latest.set(row.recipeId, people);
	}
	return new Map([...latest].map(([id, people]) => [id, average([...people.values()])]));
}

export function recipeCooks(recipeId: number) {
	const log = db()
		.select(entry)
		.from(cookLogs)
		.innerJoin(users, eq(users.id, cookLogs.userId))
		.where(eq(cookLogs.recipeId, recipeId))
		.orderBy(...newestFirst)
		.all();
	// The log is newest first, so the first rating seen for a person is their latest.
	const people = new Map<number, { userId: number; name: string; rating: number }>();
	for (const c of log)
		if (c.rating && !people.has(c.userId))
			people.set(c.userId, { userId: c.userId, name: c.name, rating: c.rating });
	const rated = [...people.values()];
	return { log, rated, average: rated.length ? average(rated.map((p) => p.rating)) : null };
}

export const history = () =>
	db()
		.select({ ...entry, title: recipes.title, image: recipes.image })
		.from(cookLogs)
		.innerJoin(users, eq(users.id, cookLogs.userId))
		.innerJoin(recipes, eq(recipes.id, cookLogs.recipeId))
		.orderBy(...newestFirst)
		.all();

/** One entry per recipe, most recently cooked first. */
export function cookedRecipes() {
	const rated = ratings();
	const grouped = new Map<number, ReturnType<typeof history>>();
	for (const cook of history()) grouped.set(cook.recipeId, [...(grouped.get(cook.recipeId) ?? []), cook]);
	return [...grouped.values()].map((cooks) => ({
		...cooks[0],
		times: cooks.length,
		average: rated.get(cooks[0].recipeId) ?? null,
		note: cooks.find((c) => c.note)?.note ?? ''
	}));
}

export function logCook(form: FormData, recipeId: number, userId: number) {
	const cookedOn = String(form.get('cookedOn') ?? '');
	const rating = Number(form.get('rating')) || null;
	const note = String(form.get('note') ?? '').trim();

	const date = new Date(`${cookedOn}T00:00:00Z`);
	// Rejects impossible dates such as 31 February, which would otherwise roll over.
	const real = !Number.isNaN(date.getTime()) && date.toISOString().startsWith(cookedOn);
	// A day of slack for time zones ahead of the server.
	if (!/^\d{4}-\d{2}-\d{2}$/.test(cookedOn) || !real || date.getTime() > Date.now() + 86_400_000)
		return fail(400, { error: 'Pick a date that is not in the future.' });
	if (rating !== null && ![1, 2, 3, 4, 5].includes(rating))
		return fail(400, { error: 'Ratings are from 1 to 5 stars.' });

	db().insert(cookLogs).values({ recipeId, userId, cookedOn, rating, note }).run();
	return { logged: true };
}

/** People remove their own entries; the admin can remove any. */
export function removeCook(id: number, recipeId: number, user: { id: number; role: string }) {
	const removed = db()
		.delete(cookLogs)
		.where(
			and(
				eq(cookLogs.id, id),
				eq(cookLogs.recipeId, recipeId),
				user.role === 'admin' ? undefined : eq(cookLogs.userId, user.id)
			)
		)
		.run();
	if (!removed.changes) error(403, 'You can only remove your own entries.');
}
