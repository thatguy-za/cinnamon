import { error, fail } from '@sveltejs/kit';
import { and, asc, desc, eq, inArray, notInArray, sql } from 'drizzle-orm';
import { ratings } from './cooks.ts';
import { db } from './db.ts';
import { deleteImage, saveImage } from './images.ts';
import { categories, recipeCategories, recipes, users } from './schema.ts';

const card = {
	id: recipes.id,
	title: recipes.title,
	image: recipes.image,
	prepMinutes: recipes.prepMinutes,
	cookMinutes: recipes.cookMinutes
};

export const allCategories = () =>
	db().select().from(categories).orderBy(asc(categories.name)).all();

export const UNCATEGORISED = -1;

/** Recipe books for the home screen, each with its newest photo as the cover. */
export function books() {
	const all = db()
		.select({ id: recipes.id, image: recipes.image })
		.from(recipes)
		.orderBy(desc(recipes.createdAt), desc(recipes.id))
		.all();
	const links = db().select().from(recipeCategories).all();
	const filed = new Set(links.map((l) => l.recipeId));
	const book = (id: number, name: string, list: typeof all) => ({
		id,
		name,
		count: list.length,
		covers: list.flatMap((r) => (r.image ? [r.image] : [])).slice(0, 3)
	});

	const loose = all.filter((r) => !filed.has(r.id));
	return [
		book(0, 'All recipes', all),
		...allCategories().map((c) => {
			const ids = new Set(links.filter((l) => l.categoryId === c.id).map((l) => l.recipeId));
			return book(c.id, c.name, all.filter((r) => ids.has(r.id)));
		}),
		...(loose.length ? [book(UNCATEGORISED, 'Uncategorised', loose)] : [])
	];
}

/** The newest recipes, for the home screen. */
export function recentRecipes(limit = 8) {
	const rated = ratings();
	return db()
		.select(card)
		.from(recipes)
		.orderBy(desc(recipes.createdAt), desc(recipes.id))
		.limit(limit)
		.all()
		.map((r) => ({ ...r, rating: rated.get(r.id) ?? null }));
}

export const SORTS = ['az', 'newest', 'rated', 'quickest'] as const;
export type Sort = (typeof SORTS)[number];

/** Recipes in a book (0 for all), narrowed by search words and a tag. */
export function searchRecipes(query: string, categoryId: number, tag: string, sort: Sort = 'az') {
	// Quote each word so that user input is never read as FTS syntax.
	const match = query
		.split(/\s+/)
		.filter(Boolean)
		.map((w) => `"${w.replaceAll('"', '""')}"*`)
		.join(' ');
	const linked = db().select({ id: recipeCategories.recipeId }).from(recipeCategories);
	const inBook =
		categoryId === UNCATEGORISED
			? notInArray(recipes.id, linked)
			: categoryId
				? inArray(recipes.id, linked.where(eq(recipeCategories.categoryId, categoryId)))
				: undefined;
	const rated = ratings();
	const rows = db()
		.select({ ...card, tags: recipes.tags, createdAt: recipes.createdAt })
		.from(recipes)
		.where(
			and(
				match
					? sql`${recipes.id} IN (SELECT rowid FROM recipes_fts WHERE recipes_fts MATCH ${match})`
					: undefined,
				inBook
			)
		)
		.orderBy(asc(recipes.title))
		.all()
		.map((r) => ({ ...r, rating: rated.get(r.id) ?? null }));

	const tags = [...new Set(rows.flatMap((r) => r.tags))].sort((a, b) => a.localeCompare(b));
	// Rows arrive by title, and sorting is stable, so that stays the tie-break.
	const minutes = (r: (typeof rows)[number]) => (r.prepMinutes ?? 0) + (r.cookMinutes ?? 0) || Infinity;
	if (sort === 'newest') rows.sort((a, b) => Number(b.createdAt) - Number(a.createdAt) || b.id - a.id);
	if (sort === 'rated') rows.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
	if (sort === 'quickest') rows.sort((a, b) => minutes(a) - minutes(b) || 0);

	return { tags, results: tag ? rows.filter((r) => r.tags.includes(tag)) : rows };
}

export function getRecipe(id: string) {
	const recipe = db().select().from(recipes).where(eq(recipes.id, Number(id))).get();
	if (!recipe) error(404, 'Recipe not found');
	const cats = db()
		.select({ id: categories.id, name: categories.name })
		.from(recipeCategories)
		.innerJoin(categories, eq(categories.id, recipeCategories.categoryId))
		.where(eq(recipeCategories.recipeId, recipe.id))
		.all();
	const author = recipe.createdBy
		? db().select({ name: users.name }).from(users).where(eq(users.id, recipe.createdBy)).get()
		: undefined;
	return { ...recipe, categories: cats, author: author?.name ?? null };
}

const lines = (values: FormDataEntryValue[]) =>
	values
		.flatMap((value) => String(value).split('\n'))
		.map((l) => l.trim())
		.filter(Boolean);

const minutes = (value: FormDataEntryValue | null) => {
	const n = Math.round(Number(value));
	return n > 0 ? n : null;
};

/** Creates a recipe, or updates `id`. Returns the recipe id, or a form failure. */
export async function saveRecipe(
	form: FormData,
	userId: number,
	id?: number,
	viaTelegram = false
) {
	const text = (name: string) => String(form.get(name) ?? '').trim();
	const values = {
		title: text('title'),
		description: text('description'),
		servings: text('servings'),
		prepMinutes: minutes(form.get('prepMinutes')),
		cookMinutes: minutes(form.get('cookMinutes')),
		sourceUrl: text('sourceUrl'),
		ingredients: lines(form.getAll('ingredients')),
		steps: lines(form.getAll('steps')),
		notes: text('notes'),
		tags: [
			...new Set(
				text('tags')
					.split(',')
					.map((t) => t.trim())
					.filter(Boolean)
					.map((t) => t[0].toUpperCase() + t.slice(1).toLowerCase())
			)
		]
	};
	if (!values.title) return { failure: fail(400, { error: 'Give the recipe a title.' }) };
	if (values.sourceUrl && !/^https?:\/\//i.test(values.sourceUrl))
		return { failure: fail(400, { error: 'The source link must start with http.' }) };

	const previous = id ? getRecipe(String(id)).image : null;
	let image: string | undefined;
	const file = form.get('image');
	if (file instanceof File && file.size) {
		try {
			image = await saveImage(Buffer.from(await file.arrayBuffer()));
		} catch {
			return { failure: fail(400, { error: 'That photo could not be read. Try a JPEG or PNG.' }) };
		}
	}

	const known = new Set(allCategories().map((c) => c.id));
	const chosen = [...new Set(form.getAll('category').map(Number))].filter((c) => known.has(c));

	const recipeId = db().transaction((tx) => {
		const row = id
			? tx
					.update(recipes)
					.set({ ...values, image })
					.where(eq(recipes.id, id))
					.returning()
					.get()
			: tx
					.insert(recipes)
					.values({ ...values, image, createdBy: userId, viaTelegram })
					.returning()
					.get();
		tx.delete(recipeCategories).where(eq(recipeCategories.recipeId, row.id)).run();
		if (chosen.length)
			tx.insert(recipeCategories)
				.values(chosen.map((categoryId) => ({ recipeId: row.id, categoryId })))
				.run();
		return row.id;
	});

	if (image) await deleteImage(previous);
	return { id: recipeId };
}

export async function removeRecipe(id: string) {
	const recipe = getRecipe(id);
	db().delete(recipes).where(eq(recipes.id, recipe.id)).run();
	await deleteImage(recipe.image);
}
