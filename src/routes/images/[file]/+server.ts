import { error } from '@sveltejs/kit';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { imageDir } from '#lib/server/images.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => {
	if (!/^[0-9a-f-]{36}(-thumb)?\.webp$/.test(params.file)) error(404);
	const body = await readFile(join(imageDir(), params.file)).catch(() => error(404));
	return new Response(new Uint8Array(body), {
		headers: {
			'content-type': 'image/webp',
			'cache-control': 'private, max-age=31536000, immutable'
		}
	});
};
