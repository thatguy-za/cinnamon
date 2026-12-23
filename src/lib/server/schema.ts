import { index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

const createdAt = () =>
	integer('created_at', { mode: 'timestamp' })
		.notNull()
		.$defaultFn(() => new Date());

export const users = sqliteTable('users', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	username: text('username').notNull().unique(),
	name: text('name').notNull(),
	passwordHash: text('password_hash').notNull(),
	telegramId: integer('telegram_id').unique(),
	role: text('role', { enum: ['admin', 'member'] })
		.notNull()
		.default('member'),
	createdAt: createdAt()
});

export const sessions = sqliteTable('sessions', {
	id: text('id').primaryKey(),
	userId: integer('user_id')
		.notNull()
		.references(() => users.id, { onDelete: 'cascade' }),
	expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull()
});

export const categories = sqliteTable('categories', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	name: text('name').notNull().unique()
});

export const recipes = sqliteTable('recipes', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	title: text('title').notNull(),
	description: text('description').notNull().default(''),
	image: text('image'),
	servings: text('servings').notNull().default(''),
	prepMinutes: integer('prep_minutes'),
	cookMinutes: integer('cook_minutes'),
	sourceUrl: text('source_url').notNull().default(''),
	ingredients: text('ingredients', { mode: 'json' }).$type<string[]>().notNull(),
	steps: text('steps', { mode: 'json' }).$type<string[]>().notNull(),
	notes: text('notes').notNull().default(''),
	tags: text('tags', { mode: 'json' }).$type<string[]>().notNull(),
	createdBy: integer('created_by').references(() => users.id, { onDelete: 'set null' }),
	viaTelegram: integer('via_telegram', { mode: 'boolean' }).notNull().default(false),
	createdAt: createdAt()
});

export const recipeCategories = sqliteTable(
	'recipe_categories',
	{
		recipeId: integer('recipe_id')
			.notNull()
			.references(() => recipes.id, { onDelete: 'cascade' }),
		categoryId: integer('category_id')
			.notNull()
			.references(() => categories.id, { onDelete: 'cascade' })
	},
	(t) => [primaryKey({ columns: [t.recipeId, t.categoryId] })]
);

export const cookLogs = sqliteTable(
	'cook_logs',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		recipeId: integer('recipe_id')
			.notNull()
			.references(() => recipes.id, { onDelete: 'cascade' }),
		userId: integer('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		/** Calendar date, YYYY-MM-DD, as the cook saw it. */
		cookedOn: text('cooked_on').notNull(),
		rating: integer('rating'),
		note: text('note').notNull().default(''),
		createdAt: createdAt()
	},
	(t) => [index('cook_logs_recipe').on(t.recipeId)]
);

export const settings = sqliteTable('settings', {
	key: text('key').primaryKey(),
	value: text('value').notNull()
});

export const LOG_KINDS = ['telegram', 'ai', 'video', 'account', 'error'] as const;
export type LogKind = (typeof LOG_KINDS)[number];

export const events = sqliteTable(
	'events',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		at: integer('at', { mode: 'timestamp' })
			.notNull()
			.$defaultFn(() => new Date()),
		kind: text('kind', { enum: LOG_KINDS }).notNull(),
		level: text('level', { enum: ['info', 'error'] }).notNull(),
		message: text('message').notNull(),
		detail: text('detail').notNull(),
		userId: integer('user_id').references(() => users.id, { onDelete: 'set null' })
	},
	(t) => [index('events_at_idx').on(t.at)]
);
