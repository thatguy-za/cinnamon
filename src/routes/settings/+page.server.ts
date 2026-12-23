import { fail } from '@sveltejs/kit';
import { asc, eq } from 'drizzle-orm';
import * as bot from '#lib/server/bot.ts';
import * as auth from '#lib/server/auth.ts';
import { db } from '#lib/server/db.ts';
import { log } from '#lib/server/log.ts';
import { categories, sessions, users } from '#lib/server/schema.ts';
import { aiConfig, aiSummary, saveAi, setTelegramToken, telegramToken } from '#lib/server/settings.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => ({
	ai: locals.user?.role === 'admin' ? aiSummary() : null,
	telegram: {
		...bot.botStatus(),
		hasToken: !!telegramToken(),
		linked: !!db().select().from(users).where(eq(users.id, locals.user!.id)).get()?.telegramId
	},
	members: db()
		.select({ id: users.id, name: users.name, username: users.username, role: users.role })
		.from(users)
		.orderBy(asc(users.id))
		.all(),
	categories: db().select().from(categories).orderBy(asc(categories.name)).all()
});

export const actions: Actions = {
	addMember: async ({ request, locals }) => {
		auth.requireAdmin(locals);
		const { name, username, password, error: problem } = auth.readAccount(await request.formData());
		if (problem) return fail(400, { error: problem });
		const passwordHash = await auth.hashPassword(password);
		const added = db()
			.insert(users)
			.values({ name, username, passwordHash })
			.onConflictDoNothing()
			.run();
		if (!added.changes) return fail(400, { error: 'That username is taken.' });
		log('account', `Added the account @${username}`, { userId: locals.user!.id });
		return { message: `${name} can now log in.` };
	},

	removeMember: async ({ request, locals }) => {
		auth.requireAdmin(locals);
		const id = Number((await request.formData()).get('id'));
		if (id === locals.user!.id) return fail(400, { error: 'You cannot remove yourself.' });
		const removed = db().delete(users).where(eq(users.id, id)).returning().get();
		if (removed) log('account', `Removed the account @${removed.username}`, { userId: locals.user!.id });
		return { message: 'Member removed.' };
	},

	setRole: async ({ request, locals }) => {
		auth.requireAdmin(locals);
		const form = await request.formData();
		const id = Number(form.get('id'));
		const role = form.get('role') === 'admin' ? 'admin' : 'member';
		// Nobody changes their own role, so there is always an admin left.
		if (id === locals.user!.id) return fail(400, { error: 'You cannot change your own role.' });
		const changed = db().update(users).set({ role }).where(eq(users.id, id)).returning().get();
		if (!changed) return fail(400, { error: 'That person no longer exists.' });
		log('account', `Made @${changed.username} ${role === 'admin' ? 'an admin' : 'a user'}`, {
			userId: locals.user!.id
		});
		return { message: `${changed.name} is now ${role === 'admin' ? 'an admin' : 'a user'}.` };
	},

	password: async ({ request, locals, cookies, url }) => {
		const form = await request.formData();
		const password = String(form.get('password') ?? '');
		// Admins may reset anyone's password; members only their own.
		const id = Number(form.get('id') ?? locals.user!.id);
		if (id !== locals.user!.id) auth.requireAdmin(locals);
		if (password.length < auth.MIN_PASSWORD)
			return fail(400, { error: `Password must be at least ${auth.MIN_PASSWORD} characters.` });
		const passwordHash = await auth.hashPassword(password);
		db().update(users).set({ passwordHash }).where(eq(users.id, id)).run();
		db().delete(sessions).where(eq(sessions.userId, id)).run();
		if (id === locals.user!.id) auth.startSession(cookies, url, id);
		const whose = db().select().from(users).where(eq(users.id, id)).get()?.username;
		log('account', `Changed the password for @${whose}`, { userId: locals.user!.id });
		return { message: 'Password changed.' };
	},

	ai: async ({ request, locals }) => {
		auth.requireAdmin(locals);
		saveAi(await request.formData());
		const { provider, model } = aiConfig();
		log('account', `Changed the AI settings: ${provider} ${model}`, { userId: locals.user!.id });
		return { aiSaved: true };
	},

	telegramToken: async ({ request, locals }) => {
		auth.requireAdmin(locals);
		const form = await request.formData();
		const token = String(form.get('token') ?? '').trim();
		if (!form.get('remove') && !token) return fail(400, { error: 'Paste the bot token first.' });
		setTelegramToken(form.get('remove') ? '' : token);
		log('account', `${form.get('remove') ? 'Removed' : 'Saved'} the Telegram bot token`, { userId: locals.user!.id });
		await bot.startBot();
		const { problem } = bot.botStatus();
		if (problem) return fail(400, { error: problem });
		return { message: token ? 'Telegram bot connected.' : 'Telegram bot removed.' };
	},

	telegramLink: async ({ locals }) => ({ linkCode: bot.linkCode(locals.user!.id) }),

	telegramUnlink: async ({ locals }) => {
		db().update(users).set({ telegramId: null }).where(eq(users.id, locals.user!.id)).run();
		log('telegram', 'Telegram disconnected', { userId: locals.user!.id });
		return { message: 'Telegram disconnected.' };
	},

	addCategory: async ({ request, locals }) => {
		auth.requireAdmin(locals);
		const name = String((await request.formData()).get('name') ?? '').trim();
		if (name && db().insert(categories).values({ name }).onConflictDoNothing().run().changes)
			log('account', `Added the recipe book ${name}`, { userId: locals.user!.id });
	},

	removeCategory: async ({ request, locals }) => {
		auth.requireAdmin(locals);
		const id = Number((await request.formData()).get('id'));
		const removed = db().delete(categories).where(eq(categories.id, id)).returning().get();
		if (removed) log('account', `Removed the recipe book ${removed.name}`, { userId: locals.user!.id });
	}
};
