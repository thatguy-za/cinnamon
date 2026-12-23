import { redirect } from '@sveltejs/kit';
import type { Handle, HandleServerError, ServerInit } from '@sveltejs/kit/hooks';
import { hasUsers, sessionUser } from '#lib/server/auth.ts';
import { startBot } from '#lib/server/bot.ts';
import { log, reason } from '#lib/server/log.ts';

// Not awaited: the bot retries until Telegram answers, and the app must not wait for that.
export const init: ServerInit = () => void startBot();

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

export const handleError: HandleServerError = ({ error, event }) => {
	// An address that matches no page is not worth keeping.
	// Refusals such as "not found" or "admins only" are not Error objects, and are working as intended.
	if (event.route.id === null || !(error instanceof Error)) return;
	console.error(error);
	log('error', `${event.request.method} ${event.url.pathname}: ${reason(error)}`, {
		level: 'error',
		userId: event.locals.user?.id,
		detail: error instanceof Error ? error.stack : undefined
	});
};
