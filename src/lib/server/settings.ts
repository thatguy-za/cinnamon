import { eq } from 'drizzle-orm';
import { db } from './db.ts';
import { settings } from './schema.ts';

export const PROVIDERS = ['anthropic', 'openai'] as const;
export type Provider = (typeof PROVIDERS)[number];

/** Models offered in settings. All of them can read images. */
export const MODELS: Record<Provider, { id: string; label: string }[]> = {
	anthropic: [
		{ id: 'claude-opus-5-6', label: 'Claude Opus 5.6 · most accurate' },
		{ id: 'claude-sonnet-5-6', label: 'Claude Sonnet 5.6 · balanced' },
		{ id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5 · cheapest' }
	],
	openai: [
		{ id: 'gpt-6.3-astra', label: 'GPT-6.3 Astra · most accurate' },
		{ id: 'gpt-6.2-sol', label: 'GPT-6.2 Sol · balanced' },
		{ id: 'gpt-6.1-terra', label: 'GPT-6.1 Terra · cheaper' },
		{ id: 'gpt-6-luna', label: 'GPT-6 Luna · cheapest' }
	]
};

const DEFAULT_MODELS: Record<Provider, string> = {
	anthropic: 'claude-opus-5-6',
	openai: 'gpt-6.2-sol'
};

/** The saved choice, or the default if it is unset or no longer offered. */
function modelFor(provider: Provider) {
	const saved = get(`ai.${provider}.model`);
	return MODELS[provider].some((m) => m.id === saved) ? saved : DEFAULT_MODELS[provider];
}

const get = (key: string) =>
	db().select().from(settings).where(eq(settings.key, key)).get()?.value ?? '';

function set(key: string, value: string) {
	if (!value) db().delete(settings).where(eq(settings.key, key)).run();
	else
		db()
			.insert(settings)
			.values({ key, value })
			.onConflictDoUpdate({ target: settings.key, set: { value } })
			.run();
}

/** For speech to text, which only OpenAI offers, whichever provider is chosen. */
export const openaiKey = () => get('ai.openai.key');

/** Includes API keys, so it must never be returned to the browser. */
export function aiConfig() {
	const provider: Provider = get('ai.provider') === 'openai' ? 'openai' : 'anthropic';
	return {
		provider,
		apiKey: get(`ai.${provider}.key`),
		model: modelFor(provider)
	};
}

/** What the settings page may see: only the last four characters of each key. */
export const aiSummary = () => ({
	provider: aiConfig().provider,
	providers: PROVIDERS.map((id) => ({
		id,
		keyHint: get(`ai.${id}.key`).slice(-4),
		model: modelFor(id),
		models: MODELS[id]
	}))
});

/** A blank key field keeps the saved key. */
export function saveAi(form: FormData) {
	const text = (name: string) => String(form.get(name) ?? '').trim();
	const provider = text('provider');
	if (PROVIDERS.includes(provider as Provider)) set('ai.provider', provider);
	for (const id of PROVIDERS) {
		set(`ai.${id}.model`, text(`${id}Model`));
		if (form.get(`${id}Remove`)) set(`ai.${id}.key`, '');
		else if (text(`${id}Key`)) set(`ai.${id}.key`, text(`${id}Key`));
	}
}

export const telegramToken = () => get('telegram.token');
export const setTelegramToken = (token: string) => set('telegram.token', token);
