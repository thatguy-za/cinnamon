import { error, type Cookies } from '@sveltejs/kit';
import { count, eq, lt } from 'drizzle-orm';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { db } from './db.ts';
import { sessions, users } from './schema.ts';

const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;
const SESSION_DAYS = 90;
export const MIN_PASSWORD = 8;

export async function hashPassword(password: string) {
	const salt = randomBytes(16);
	const hash = await scryptAsync(password, salt, 64);
	return `${salt.toString('hex')}:${hash.toString('hex')}`;
}

export async function verifyPassword(password: string, stored: string) {
	const [salt, hash] = stored.split(':');
	const actual = await scryptAsync(password, Buffer.from(salt, 'hex'), 64);
	return timingSafeEqual(actual, Buffer.from(hash, 'hex'));
}

export const hasUsers = () => db().select({ n: count() }).from(users).get()!.n > 0;

const sessionId = (token: string) => createHash('sha256').update(token).digest('hex');

export function startSession(cookies: Cookies, url: URL, userId: number) {
	const token = randomBytes(32).toString('base64url');
	const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
	db().delete(sessions).where(lt(sessions.expiresAt, new Date())).run();
	db().insert(sessions).values({ id: sessionId(token), userId, expiresAt }).run();
	cookies.set('session', token, {
		path: '/',
		sameSite: 'lax',
		// Many self-hosted installs run over plain HTTP on the LAN.
		secure: url.protocol === 'https:',
		expires: expiresAt
	});
}

export function endSession(cookies: Cookies) {
	const token = cookies.get('session');
	if (token) db().delete(sessions).where(eq(sessions.id, sessionId(token))).run();
	cookies.delete('session', { path: '/' });
}

export function sessionUser(token: string | undefined) {
	if (!token) return null;
	const row = db()
		.select({
			id: users.id,
			name: users.name,
			username: users.username,
			role: users.role,
			expiresAt: sessions.expiresAt
		})
		.from(sessions)
		.innerJoin(users, eq(users.id, sessions.userId))
		.where(eq(sessions.id, sessionId(token)))
		.get();
	if (!row || row.expiresAt < new Date()) return null;
	const { expiresAt: _, ...user } = row;
	return user;
}

export function requireAdmin(locals: App.Locals) {
	if (locals.user?.role !== 'admin') error(403, 'Only a household admin can do that.');
}

/** Validates the new-account fields shared by setup and household settings. */
export function readAccount(form: FormData) {
	const name = String(form.get('name') ?? '').trim();
	const username = String(form.get('username') ?? '')
		.trim()
		.toLowerCase();
	const password = String(form.get('password') ?? '');
	let error = '';
	if (!name || !username) error = 'Name and username are required.';
	else if (password.length < MIN_PASSWORD)
		error = `Password must be at least ${MIN_PASSWORD} characters.`;
	return { name, username, password, error };
}

// Slows down password guessing. In memory, so it resets on restart.
const failures = new Map<string, { n: number; until: number }>();
export const isLocked = (key: string) => {
	const f = failures.get(key);
	return !!f && f.n >= 8 && f.until > Date.now();
};
export const recordFailure = (key: string) => {
	const f = failures.get(key);
	const n = f && f.until > Date.now() ? f.n + 1 : 1;
	failures.set(key, { n, until: Date.now() + 10 * 60_000 });
};
export const clearFailures = (key: string) => failures.delete(key);
