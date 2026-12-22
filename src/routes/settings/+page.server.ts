import { error, fail } from '@sveltejs/kit';
import { asc, eq } from 'drizzle-orm';
import * as bot from '#lib/server/bot.ts';
import * as auth from '#lib/server/auth.ts';
import { db } from '#lib/server/db.ts';
import { categories, sessions, users } from '#lib/server/schema.ts';
import { aiSummary, saveAi, setTelegramToken, telegramToken } from '#lib/server/settings.ts';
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

function requireAdmin(locals: App.Locals) {
	if (locals.user?.role !== 'admin') error(403, 'Only the household admin can do that.');
}

export const actions: Actions = {
	addMember: async ({ request, locals }) => {
		requireAdmin(locals);
		const { name, username, password, error: problem } = auth.readAccount(await request.formData());
		if (problem) return fail(400, { error: problem });
		const passwordHash = await auth.hashPassword(password);
		const added = db()
			.insert(users)
			.values({ name, username, passwordHash })
			.onConflictDoNothing()
			.run();
		if (!added.changes) return fail(400, { error: 'That username is taken.' });
		return { message: `${name} can now log in.` };
	},

	removeMember: async ({ request, locals }) => {
		requireAdmin(locals);
		const id = Number((await request.formData()).get('id'));
		if (id === locals.user!.id) return fail(400, { error: 'You cannot remove yourself.' });
		db().delete(users).where(eq(users.id, id)).run();
		return { message: 'Member removed.' };
	},

	password: async ({ request, locals, cookies, url }) => {
		const form = await request.formData();
		const password = String(form.get('password') ?? '');
		// Admins may reset anyone's password; members only their own.
		const id = Number(form.get('id') ?? locals.user!.id);
		if (id !== locals.user!.id) requireAdmin(locals);
		if (password.length < auth.MIN_PASSWORD)
			return fail(400, { error: `Password must be at least ${auth.MIN_PASSWORD} characters.` });
		const passwordHash = await auth.hashPassword(password);
		db().update(users).set({ passwordHash }).where(eq(users.id, id)).run();
		db().delete(sessions).where(eq(sessions.userId, id)).run();
		if (id === locals.user!.id) auth.startSession(cookies, url, id);
		return { message: 'Password changed.' };
	},

	ai: async ({ request, locals }) => {
		requireAdmin(locals);
		saveAi(await request.formData());
		return { aiSaved: true };
	},

	telegramToken: async ({ request, locals }) => {
		requireAdmin(locals);
		const form = await request.formData();
		const token = String(form.get('token') ?? '').trim();
		if (!form.get('remove') && !token) return fail(400, { error: 'Paste the bot token first.' });
		setTelegramToken(form.get('remove') ? '' : token);
		await bot.startBot();
		const { problem } = bot.botStatus();
		if (problem) return fail(400, { error: problem });
		return { message: token ? 'Telegram bot connected.' : 'Telegram bot removed.' };
	},

	telegramLink: async ({ locals }) => ({ linkCode: bot.linkCode(locals.user!.id) }),

	telegramUnlink: async ({ locals }) => {
		db().update(users).set({ telegramId: null }).where(eq(users.id, locals.user!.id)).run();
		return { message: 'Telegram disconnected.' };
	},

	addCategory: async ({ request }) => {
		const name = String((await request.formData()).get('name') ?? '').trim();
		if (name) db().insert(categories).values({ name }).onConflictDoNothing().run();
	},

	removeCategory: async ({ request }) => {
		const id = Number((await request.formData()).get('id'));
		db().delete(categories).where(eq(categories.id, id)).run();
	}
};
