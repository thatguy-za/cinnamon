import { AiError, recipeFromVideo } from './ai.ts';
import { log, reason } from './log.ts';
import { allCategories, saveRecipe } from './recipes.ts';
import { readVideo } from './video.ts';

/** Reads a video link and saves it as a recipe. */
export async function importVideo(url: string, userId: number, viaTelegram = false) {
	log('video', `Import started${viaTelegram ? ' from Telegram' : ''}`, { userId, detail: url });
	try {
		const saved = await readAndSave(url, userId, viaTelegram);
		log('video', `Saved “${saved.title}”`, { userId, detail: url });
		return saved;
	} catch (error) {
		log('video', `Import failed: ${reason(error)}`, { userId, level: 'error', detail: url });
		throw error;
	}
}

async function readAndSave(url: string, userId: number, viaTelegram: boolean) {
	const video = await readVideo(url, userId);
	const categories = allCategories();
	const draft = await recipeFromVideo(video.frames, video, categories.map((c) => c.name), userId);
	// The thumbnail often has a title written across it, so it is only the fallback.
	const photo = video.frames[draft.coverPicture - 1] ?? video.thumbnail ?? video.frames.at(-1);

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
	if (photo) form.set('image', new File([new Uint8Array(photo)], 'photo'));

	let result = await saveRecipe(form, userId, undefined, viaTelegram);
	if (result.failure && form.has('image')) {
		form.delete('image');
		result = await saveRecipe(form, userId, undefined, viaTelegram);
	}
	if (result.failure) throw new AiError('The recipe came back incomplete and was not saved.');
	return { id: result.id, title: draft.title };
}
