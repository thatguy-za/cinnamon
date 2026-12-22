import { redirect } from '@sveltejs/kit';
import type { Handle, ServerInit } from '@sveltejs/kit/hooks';
import { hasUsers, sessionUser } from '#lib/server/auth.ts';
import { startBot } from '#lib/server/bot.ts';

export const init: ServerInit = () => startBot();

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.user = sessionUser(event.cookies.get('session'));
	const path = event.url.pathname;

	if (!event.locals.user) {
		const open = hasUsers() ? '/login' : '/setup';
		if (path !== open) redirect(303, open);
	} else if (path === '/login' || path === '/setup') {
		redirect(303, '/');
	}

	return resolve(event);
};
