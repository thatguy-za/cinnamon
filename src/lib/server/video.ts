import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { copyFile, mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { AiError, transcribe } from './ai.ts';
import { dataDir } from './db.ts';
import { log } from './log.ts';

const run = promisify(execFile);
const HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'instagram.com', 'www.instagram.com'];
const MAX_SECONDS = 600;

/** The first YouTube or Instagram link in a message. Nothing else is ever downloaded. */
export function videoUrl(text: string) {
	for (const word of text.match(/https:\/\/\S+/g) ?? []) {
		const url = URL.parse(word);
		if (url && !url.port && !url.username && HOSTS.includes(url.hostname)) return url.href;
	}
}

async function download(url: string, dir: string, userId: number) {
	const args = [
		'--ignore-config', '--no-update', '--no-playlist', '--js-runtimes', 'node',
		'--match-filters', `duration<=?${MAX_SECONDS} & !is_live`,
		'--max-filesize', '150M',
		// "res" is the shorter side, so vertical videos come down as 720 wide.
		'-S', 'res:720', '-f', 'bv*+ba/b', '--merge-output-format', 'mp4',
		'--write-info-json', '--write-thumbnail',
		'-o', join(dir, 'video.%(ext)s')
	];
	const cookies = resolve(dataDir(), 'cookies.txt');
	if (existsSync(cookies)) {
		// yt-dlp writes cookies back, so give it a copy.
		await copyFile(cookies, join(dir, 'cookies.txt'));
		args.push('--cookies', join(dir, 'cookies.txt'));
	}
	try {
		await run(process.env.YTDLP_PATH || 'yt-dlp', [...args, '--', url], { timeout: 180_000, maxBuffer: 5_000_000 });
	} catch (error) {
		const { code, stderr } = error as { code?: string; stderr?: string };
		if (code === 'ENOENT') throw new AiError('yt-dlp is not installed on the server.');
		console.error('yt-dlp failed:', stderr?.slice(-600));
		log('video', 'yt-dlp could not download the video', {
			userId,
			level: 'error',
			detail: { url, output: stderr?.slice(-3000) }
		});
		throw new AiError(
			/log ?in|cookies|rate.limit|private/i.test(stderr ?? '')
				? 'That site wants a login for this video. The README explains how to add cookies.'
				: 'That video could not be downloaded.'
		);
	}
}

/** Downloads a video and pulls out what a recipe can be read from. */
export async function readVideo(url: string, userId: number) {
	const dir = await mkdtemp(join(tmpdir(), 'cinnamon-'));
	try {
		await download(url, dir, userId);
		log('video', 'Video downloaded', { userId, detail: url });
		const files = await readdir(dir);
		const video = files.find((f) => /^video\.(mp4|webm|mkv|mov)$/.test(f));
		if (!video) throw new AiError('Only videos up to 10 minutes long can be read.');
		const info = JSON.parse(await readFile(join(dir, 'video.info.json'), 'utf8'));
		const source = join(dir, video);

		// Eight frames spread over the clip, plus the last moment, where the dish is usually shown.
		// Kept at full size because one of them becomes the recipe photo.
		const every = Math.max(1, (Number(info.duration) || 60) / 8);
		const ffmpeg = (input: string[], ...args: string[]) =>
			run('ffmpeg', ['-nostdin', '-loglevel', 'error', ...input, '-i', source, ...args], { timeout: 120_000 });
		const full = 'scale=1280:1280:force_original_aspect_ratio=decrease';
		await ffmpeg([], '-vf', `fps=1/${every},${full}`, '-frames:v', '8', '-q:v', '3', join(dir, 'frame1%d.jpg'));
		await ffmpeg(['-sseof', '-0.5'], '-vf', full, '-frames:v', '1', '-q:v', '3', join(dir, 'frame2.jpg'));
		const frames = await Promise.all(
			(await readdir(dir)).filter((f) => f.startsWith('frame')).sort().map((f) => readFile(join(dir, f)))
		);

		let transcript = '';
		const audio = join(dir, 'audio.mp3');
		// A silent video has no audio stream, which is fine.
		if (await ffmpeg([], '-vn', '-ac', '1', '-ar', '16000', '-b:a', '48k', audio).then(() => true, () => false))
			transcript = await transcribe(audio, userId);

		const thumbnail = files.find((f) => /^video\.(jpg|jpeg|png|webp)$/.test(f));
		return {
			frames,
			thumbnail: thumbnail ? await readFile(join(dir, thumbnail)) : undefined,
			url: String(info.webpage_url || url),
			title: String(info.title ?? '').slice(0, 300),
			caption: String(info.description ?? '').slice(0, 5000),
			transcript: transcript.slice(0, 20_000)
		};
	} finally {
		await rm(dir, { recursive: true, force: true });
	}
}
