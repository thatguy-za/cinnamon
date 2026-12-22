<script lang="ts">
	import { onMount } from 'svelte';

	const options = [
		{ value: '', label: 'Auto' },
		{ value: 'light', label: 'Light' },
		{ value: 'dark', label: 'Dark' }
	];
	let theme = $state('');
	onMount(() => (theme = document.documentElement.dataset.theme ?? ''));

	function choose(value: string) {
		theme = value;
		if (value) document.documentElement.dataset.theme = value;
		else delete document.documentElement.dataset.theme;
		try {
			localStorage.setItem('theme', value);
		} catch {
			// Private browsing: the choice lasts until the page is reloaded.
		}
	}
</script>

<div class="panel p-4">
	<div class="flex gap-1 rounded-full bg-raised p-1">
	{#each options as o (o.value)}
		<button type="button" class="flex-1 cursor-pointer rounded-full py-2 text-sm font-semibold {theme === o.value ? 'bg-cream text-ink' : 'text-muted'}" aria-pressed={theme === o.value} onclick={() => choose(o.value)}>{o.label}</button>
	{/each}
	</div>
</div>
