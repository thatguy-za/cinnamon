import { randomBytes } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { Bot, GrammyError } from 'grammy';
import { AiError, recipeFromVideo } from './ai.ts';
import { db } from './db.ts';
import { allCategories, saveRecipe } from './recipes.ts';
import { users } from './schema.ts';
import { telegramToken } from './settings.ts';
import { readVideo, videoUrl } from './video.ts';

const CODE_MINUTES = 15;
const MAX_WAITING = 5;

type State = {
	bot?: Bot;
	username: string;
	problem: string;
	codes: Map<string, { userId: number; until: number }>;
	queue: Promise<unknown>;
	waiting: number;
};

// On globalThis so a dev-server reload does not start a second bot.
const state: State = ((globalThis as { cinnamonBot?: State }).cinnamonBot ??= {
	username: '',
	problem: '',
	codes: new Map(),
	queue: Promise.resolve(),
	waiting: 0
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
	return true;
}

async function importVideo(url: string, userId: number) {
	const video = await readVideo(url);
	const categories = allCategories();
	const draft = await recipeFromVideo(video.frames, video, categories.map((c) => c.name));

	const form = new FormData();
	for (const key of ['title', 'description', 'servings', 'notes'] as const) form.set(key, draft[key]);
	form.set('prepMinutes', String(draft.prepMinutes || ''));
	form.set('cookMinutes', String(draft.cookMinutes || ''));
	form.set('sourceUrl', video.url);
	form.set('tags', draft.tags.join(','));
	for (const line of draft.ingredients) form.append('ingredients', line);
	for (const line of draft.steps) form.append('steps', line);
	const books = new Set(draft.books.map((b) => b.toLowerCase()));
	for (const c of categories) if (books.has(c.name.toLowerCase())) form.append('category', String(c.id));
	if (video.photo) form.set('image', new File([new Uint8Array(video.photo)], 'photo'));

	let result = await saveRecipe(form, userId);
	if (result.failure && form.has('image')) {
		form.delete('image');
		result = await saveRecipe(form, userId);
	}
	if (result.failure) throw new AiError('The recipe came back incomplete and was not saved.');
	return { id: result.id, title: draft.title };
}

function create(token: string) {
	const apiRoot = process.env.TELEGRAM_API_ROOT;
	const bot = new Bot(token, apiRoot ? { client: { apiRoot } } : undefined);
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
				const { id, title } = await importVideo(url, user.id);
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

	bot.catch((error) => console.error('Telegram bot error:', (error.error as Error).message));
	return bot;
}

// adapter-node announces shutdown; polling would otherwise keep the process alive.
process.removeAllListeners('sveltekit:shutdown');
process.on('sveltekit:shutdown', () => void state.bot?.stop().catch(() => {}));

/** Starts, restarts or stops the bot to match the saved token. */
export async function startBot() {
	const previous = state.bot;
	state.bot = undefined;
	state.username = state.problem = '';
	await previous?.stop().catch(() => {});

	const token = telegramToken();
	if (!token) return;
	try {
		const bot = create(token);
		await bot.init();
		state.bot = bot;
		state.username = bot.botInfo.username ?? '';
		bot.start().catch((error) => {
			if (state.bot !== bot) return;
			console.error('Telegram polling stopped:', error.message);
			state.problem = 'The bot stopped. Is the same token running somewhere else?';
		});
	} catch (error) {
		console.error('Telegram bot did not start:', (error as Error).message);
		state.problem =
			error instanceof GrammyError || /token/i.test((error as Error).message)
				? 'Telegram rejected the bot token.'
				: 'Could not reach Telegram.';
	}
}
