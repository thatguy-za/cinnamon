import { redirect } from '@sveltejs/kit';
import { allCategories, getRecipe, saveRecipe } from '#lib/server/recipes.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => ({
	recipe: getRecipe(params.id),
	categories: allCategories()
});

export const actions: Actions = {
	default: async ({ request, params, locals }) => {
		const id = getRecipe(params.id).id;
		const result = await saveRecipe(await request.formData(), locals.user!.id, id);
		if (result.failure) return result.failure;
		redirect(303, `/recipes/${result.id}`);
	}
};
