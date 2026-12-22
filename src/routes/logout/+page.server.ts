import { redirect } from '@sveltejs/kit';
import { endSession } from '#lib/server/auth.ts';
import type { Actions } from './$types';

export const actions: Actions = {
	default: ({ cookies }) => {
		endSession(cookies);
		redirect(303, '/login');
	}
};
