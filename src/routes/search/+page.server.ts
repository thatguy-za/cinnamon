import { error } from '@sveltejs/kit';
import { allCategories, searchRecipes, UNCATEGORISED } from '#lib/server/recipes.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url }) => {
	const q = url.searchParams.get('q')?.trim() ?? '';
	const category = Number(url.searchParams.get('category')) || 0;
	const tag = url.searchParams.get('tag') ?? '';
	const name =
		category === 0
			? 'All recipes'
			: category === UNCATEGORISED
				? 'Uncategorised'
				: allCategories().find((c) => c.id === category)?.name;
	if (!name) error(404, 'Recipe book not found');
	return { q, category, tag, name, ...searchRecipes(q, category, tag) };
};
