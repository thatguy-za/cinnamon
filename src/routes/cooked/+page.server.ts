import { history } from '#lib/server/cooks.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ history: history() });
