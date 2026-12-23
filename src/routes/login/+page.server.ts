import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import * as auth from '#lib/server/auth.ts';
import { db } from '#lib/server/db.ts';
import { log } from '#lib/server/log.ts';
import { users } from '#lib/server/schema.ts';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ request, cookies, url }) => {
		const form = await request.formData();
		const username = String(form.get('username') ?? '')
			.trim()
			.toLowerCase();
		const password = String(form.get('password') ?? '');

		const user = db().select().from(users).where(eq(users.username, username)).get();
		// Unknown names are not logged: they are sometimes a password typed in the wrong box.
		const who = user ? `for @${user.username}` : 'for an unknown username';

		if (auth.isLocked(username)) {
			log('account', `Log in blocked after too many attempts ${who}`, { level: 'error' });
			return fail(429, { error: 'Too many attempts. Try again in 10 minutes.', username });
		}

		if (!user || !(await auth.verifyPassword(password, user.passwordHash))) {
			auth.recordFailure(username);
			log('account', `Failed log in ${who}`, { level: 'error' });
			return fail(400, { error: 'Wrong username or password.', username });
		}

		auth.clearFailures(username);
		auth.startSession(cookies, url, user.id);
		log('account', 'Logged in', { userId: user.id });
		redirect(303, '/');
	}
};
