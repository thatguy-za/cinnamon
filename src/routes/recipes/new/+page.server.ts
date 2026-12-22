import { fail, redirect } from '@sveltejs/kit';
import { AiError, recipeFromPhotos } from '#lib/server/ai.ts';
import { allCategories, saveRecipe } from '#lib/server/recipes.ts';
import { aiConfig } from '#lib/server/settings.ts';
import type { Actions, PageServerLoad } from './$types';

const MAX_PHOTOS = 4;

export const load: PageServerLoad = ({ url }) => ({
	categories: allCategories(),
	book: Number(url.searchParams.get('book')) || 0,
	aiReady: !!aiConfig().apiKey
});

export const actions: Actions = {
	save: async ({ request, locals }) => {
		const result = await saveRecipe(await request.formData(), locals.user!.id);
		if (result.failure) return result.failure;
		redirect(303, `/recipes/${result.id}`);
	},

	scan: async ({ request }) => {
		const files = (await request.formData())
			.getAll('photos')
			.filter((f): f is File => f instanceof File && f.size > 0);
		if (!files.length) return fail(400, { scanError: 'Choose a photo first.' });
		if (files.length > MAX_PHOTOS)
			return fail(400, { scanError: `Choose at most ${MAX_PHOTOS} photos.` });

		const categories = allCategories();
		try {
			const photos = await Promise.all(files.map(async (f) => Buffer.from(await f.arrayBuffer())));
			const { books, found: _, ...draft } = await recipeFromPhotos(
				photos,
				categories.map((c) => c.name)
			);
			const chosen = new Set(books.map((b) => b.toLowerCase()));
			return {
				draft: {
					...draft,
					prepMinutes: draft.prepMinutes || null,
					cookMinutes: draft.cookMinutes || null,
					image: null,
					sourceUrl: '',
					categories: categories.filter((c) => chosen.has(c.name.toLowerCase()))
				}
			};
		} catch (error) {
			if (error instanceof AiError) return fail(400, { scanError: error.message });
			throw error;
		}
	}
};
