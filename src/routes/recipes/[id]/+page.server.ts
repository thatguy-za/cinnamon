import { redirect } from '@sveltejs/kit';
import { logCook, recipeCooks, removeCook } from '#lib/server/cooks.ts';
import { getRecipe, removeRecipe } from '#lib/server/recipes.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	const recipe = getRecipe(params.id);
	return { recipe, cooks: recipeCooks(recipe.id) };
};

export const actions: Actions = {
	log: async ({ request, params, locals }) =>
		logCook(await request.formData(), getRecipe(params.id).id, locals.user!.id),

	removeLog: async ({ request, params, locals }) => {
		const id = Number((await request.formData()).get('id'));
		removeCook(id, getRecipe(params.id).id, locals.user!);
	},

	delete: async ({ params }) => {
		await removeRecipe(params.id);
		redirect(303, '/');
	}
};
