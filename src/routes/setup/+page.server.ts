import { fail, redirect } from '@sveltejs/kit';
import { hashPassword, hasUsers, readAccount, startSession } from '#lib/server/auth.ts';
import { db } from '#lib/server/db.ts';
import { log } from '#lib/server/log.ts';
import { categories, users } from '#lib/server/schema.ts';
import type { Actions } from './$types';

const STARTER_CATEGORIES = ['Breakfast', 'Lunch', 'Dinner', 'Dessert', 'Baking', 'Drinks'];

export const actions: Actions = {
	default: async ({ request, cookies, url }) => {
		const { name, username, password, error } = readAccount(await request.formData());
		if (error) return fail(400, { error, name, username });
		const passwordHash = await hashPassword(password);

		// Re-check inside the transaction so only one first admin can be created.
		const user = db().transaction((tx) => {
			if (hasUsers()) return null;
			tx.insert(categories)
				.values(STARTER_CATEGORIES.map((name) => ({ name })))
				.onConflictDoNothing()
				.run();
			return tx
				.insert(users)
				.values({ name, username, passwordHash, role: 'admin' })
				.returning()
				.get();
		});
		if (!user) redirect(303, '/login');

		log('account', 'Household set up', { userId: user.id });
		startSession(cookies, url, user.id);
		redirect(303, '/');
	}
};
