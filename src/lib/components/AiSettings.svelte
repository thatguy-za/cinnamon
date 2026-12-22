<script lang="ts">
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';

	type Provider = {
		id: string;
		keyHint: string;
		model: string;
		models: { id: string; label: string }[];
	};
	let { ai, saved }: { ai: { provider: string; providers: Provider[] }; saved: boolean } = $props();

	const names: Record<string, string> = { anthropic: 'Anthropic', openai: 'OpenAI' };
	let provider = $state(untrack(() => ai.provider));
</script>

<form
	method="POST"
	action="?/ai"
	class="panel space-y-5 p-4"
	use:enhance={({ formElement }) =>
		async ({ update }) => {
			await update({ reset: false });
			// Don't leave typed keys sitting on the screen.
			for (const input of formElement.querySelectorAll<HTMLInputElement>('input[type=password]')) input.value = '';
		}}
>
	<fieldset class="flex gap-1 rounded-full bg-raised p-1">
		<legend class="sr-only">AI provider</legend>
		{#each ai.providers as p (p.id)}
			<label class="flex-1 cursor-pointer rounded-full py-2 text-center text-sm font-semibold text-muted has-checked:bg-cream has-checked:text-ink has-focus-visible:ring-2 has-focus-visible:ring-accent">
				<input type="radio" class="sr-only" name="provider" value={p.id} bind:group={provider} />
				{names[p.id]}
			</label>
		{/each}
	</fieldset>

	{#each ai.providers as p (p.id)}
		<div class="space-y-4" hidden={provider !== p.id}>
			<label class="block">
				<span class="flex items-baseline justify-between text-sm font-medium">
					API key
					<span class="text-xs font-normal {p.keyHint ? 'text-accent' : 'text-muted'}">{p.keyHint ? `Saved · ends in ${p.keyHint}` : 'Not set'}</span>
				</span>
				<input class="field mt-1.5" type="password" name="{p.id}Key" autocomplete="off" placeholder={p.keyHint ? 'Paste a new key to replace it' : 'Paste your key'} />
			</label>
			<label class="block">
				<span class="text-sm font-medium">Model</span>
				<select class="field mt-1.5" name="{p.id}Model" value={p.model}>
					{#each p.models as m (m.id)}<option value={m.id}>{m.label}</option>{/each}
				</select>
			</label>
		</div>
	{/each}

	<div>
		<button class="btn btn-primary w-full">{saved ? 'Saved ✓' : 'Save'}</button>
		<!-- After Save in the page, so that pressing Enter never removes a key. -->
		{#each ai.providers as p (p.id)}
			{#if p.keyHint && provider === p.id}
				<button class="btn mt-1 w-full text-sm text-muted" name="{p.id}Remove" value="1" onclick={(e) => confirm(`Remove the saved ${names[p.id]} key?`) || e.preventDefault()}>Remove saved key</button>
			{/if}
		{/each}
	</div>
</form>
<p class="mt-2 px-1 text-xs text-muted">Keys are stored unencrypted in the app's data folder. Each photo read is billed to your account.</p>
