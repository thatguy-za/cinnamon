import { books, recentRecipes } from '#lib/server/recipes.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ books: books(), recent: recentRecipes() });
