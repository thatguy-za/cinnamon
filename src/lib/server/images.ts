import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { dataDir } from './db.ts';

export const imageDir = () => join(dataDir(), 'images');

/** Stores a large and a thumbnail WebP and returns the image id. */
export async function saveImage(input: Buffer) {
	const id = randomUUID();
	mkdirSync(imageDir(), { recursive: true });
	const source = sharp(input, { limitInputPixels: 60_000_000 }).rotate();
	const write = (file: string, width: number) =>
		source
			.clone()
			.resize({ width, withoutEnlargement: true })
			.webp({ quality: 80 })
			.toFile(join(imageDir(), file));
	await Promise.all([write(`${id}.webp`, 1600), write(`${id}-thumb.webp`, 600)]);
	return id;
}

export async function deleteImage(id: string | null) {
	if (!id) return;
	for (const file of [`${id}.webp`, `${id}-thumb.webp`])
		await rm(join(imageDir(), file), { force: true });
}
