import { randomBytes } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { Bot, GrammyError } from 'grammy';
import { AiError } from './ai.ts';
import { db } from './db.ts';
import { importVideo } from './import.ts';
import { log, reason } from './log.ts';
import { users } from './schema.ts';
import { telegramToken } from './settings.ts';
import { videoUrl } from './video.ts';

const CODE_MINUTES = 15;
const MAX_WAITING = 5;

type State = {
	bot?: Bot;
	username: string;
	problem: string;
	codes: Map<string, { userId: number; until: number }>;
	queue: Promise<unknown>;
	waiting: number;
	starts: number;
};

// On globalThis so a dev-server reload does not start a second bot.
const state: State = ((globalThis as { cinnamonBot?: State }).cinnamonBot ??= {
	username: '',
	problem: '',
	codes: new Map(),
	queue: Promise.resolve(),
	waiting: 0,
	starts: 0
});

export const botStatus = () => ({ username: state.username, problem: state.problem });

export function linkCode(userId: number) {
	for (const [code, entry] of state.codes)
		if (entry.userId === userId || entry.until < Date.now()) state.codes.delete(code);
	const code = randomBytes(9).toString('base64url');
	state.codes.set(code, { userId, until: Date.now() + CODE_MINUTES * 60_000 });
	return code;
}

const account = (telegramId: number) =>
	db().select({ id: users.id }).from(users).where(eq(users.telegramId, telegramId)).get();

function link(code: string, telegramId: number) {
	const entry = state.codes.get(code);
	if (!entry || entry.until < Date.now()) return false;
	state.codes.delete(code);
	db().update(users).set({ telegramId: null }).where(eq(users.telegramId, telegramId)).run();
	db().update(users).set({ telegramId }).where(eq(users.id, entry.userId)).run();
	log('telegram', `Telegram account ${telegramId} connected`, { userId: entry.userId });
	return true;
}

/** A message as it may be logged: a link code is as good as a password while it lasts. */
function redact(text: string) {
	if (/^\/start\S*\s+\S/.test(text)) return '/start [code hidden]';
	for (const code of state.codes.keys()) text = text.replaceAll(code, '[code hidden]');
	return text;
}

function create(token: string) {
	const apiRoot = process.env.TELEGRAM_API_ROOT;
	const bot = new Bot(token, apiRoot ? { client: { apiRoot } } : undefined);
	// Everything sent to Telegram. The constant poll for new messages is only logged when it fails.
	bot.api.config.use(async (previous, method, payload, signal) => {
		const failed = (why: string) =>
			log('telegram', `${method} failed: ${why}`, { level: 'error', detail: payload });
		try {
			const response = await previous(method, payload, signal);
			if (!response.ok) failed(response.description);
			else if (method !== 'getUpdates') log('telegram', `Called ${method}`, { detail: payload });
			return response;
		} catch (error) {
			if (!signal?.aborted) failed(reason(error));
			throw error;
		}
	});

	// Everything received. From someone not connected, only their ID is kept.
	bot.use((ctx, next) => {
		const id = ctx.from?.id;
		const user = id ? account(id) : undefined;
		if (!user) log('telegram', `Message from an unconnected sender, ID ${id ?? 'unknown'}`);
		else
			log('telegram', 'Message received', {
				userId: user.id,
				detail: redact(ctx.message?.text ?? '(not a text message)')
			});
		return next();
	});
	const chat = bot.chatType('private');

	chat.command('start', async (ctx) => {
		if (ctx.match && link(ctx.match.trim(), ctx.from.id))
			await ctx.reply('Connected. Send me a YouTube Short or Instagram reel link.');
		else if (account(ctx.from.id)) await ctx.reply('Send me a YouTube Short or Instagram reel link.');
		// Strangers get no answer at all.
	});

	chat.on('message:text', async (ctx) => {
		const user = account(ctx.from.id);
		if (!user) return;
		const url = videoUrl(ctx.message.text);
		if (!url) return void (await ctx.reply('Send me a YouTube or Instagram link.'));
		if (state.waiting >= MAX_WAITING)
			return void (await ctx.reply('I have a lot waiting. Try again in a few minutes.'));
		state.waiting++;
		await ctx.reply(state.waiting > 1 ? 'Added to the queue.' : 'Reading the video, this takes a minute…');

		// One video at a time, without holding up other messages.
		state.queue = state.queue.then(async () => {
			let answer: string;
			try {
				const { id, title } = await importVideo(url, user.id, true);
				const base = process.env.ORIGIN;
				answer = `Saved “${title}”.${base ? `\n${base}/recipes/${id}` : ''}`;
			} catch (error) {
				if (!(error instanceof AiError)) console.error('Video import failed:', error);
				answer = error instanceof AiError ? error.message : 'Something went wrong with that video.';
			}
			state.waiting--;
			await ctx.reply(answer).catch((e) => console.error('Telegram reply failed:', e.message));
		});
	});

	bot.catch((error) => {
		console.error('Telegram bot error:', (error.error as Error).message);
		log('telegram', `Bot error: ${reason(error.error)}`, { level: 'error' });
	});
	return bot;
}

// adapter-node announces shutdown; polling would otherwise keep the process alive.
process.removeAllListeners('sveltekit:shutdown');
process.on('sveltekit:shutdown', () => void state.bot?.stop().catch(() => {}));

/** Starts, restarts or stops the bot to match the saved token. */
export async function startBot() {
	// A token saved while an earlier start is still retrying replaces it.
	const start = ++state.starts;
	const previous = state.bot;
	state.bot = undefined;
	state.username = state.problem = '';
	await previous?.stop().catch(() => {});

	const token = telegramToken();
	if (!token || start !== state.starts) return;
	state.problem = 'Connecting to Telegram…';
	try {
		const bot = create(token);
		await bot.init();
		if (start !== state.starts) return;
		state.problem = '';
		state.bot = bot;
		state.username = bot.botInfo.username ?? '';
		bot.start().catch((error) => {
			if (state.bot !== bot) return;
			console.error('Telegram polling stopped:', error.message);
			log('telegram', `Polling stopped: ${error.message}`, { level: 'error' });
			state.problem = 'The bot stopped. Is the same token running somewhere else?';
		});
	} catch (error) {
		if (start !== state.starts) return;
		console.error('Telegram bot did not start:', (error as Error).message);
		log('telegram', `Bot did not start: ${reason(error)}`, { level: 'error' });
		state.problem =
			error instanceof GrammyError || /token/i.test((error as Error).message)
				? 'Telegram rejected the bot token.'
				: 'Could not reach Telegram.';
	}
}
