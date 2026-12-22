import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import * as auth from '#lib/server/auth.ts';
import { db } from '#lib/server/db.ts';
import { users } from '#lib/server/schema.ts';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ request, cookies, url }) => {
		const form = await request.formData();
		const username = String(form.get('username') ?? '')
			.trim()
			.toLowerCase();
		const password = String(form.get('password') ?? '');

		if (auth.isLocked(username))
			return fail(429, { error: 'Too many attempts. Try again in 10 minutes.', username });

		const user = db().select().from(users).where(eq(users.username, username)).get();
		if (!user || !(await auth.verifyPassword(password, user.passwordHash))) {
			auth.recordFailure(username);
			return fail(400, { error: 'Wrong username or password.', username });
		}

		auth.clearFailures(username);
		auth.startSession(cookies, url, user.id);
		redirect(303, '/');
	}
};
