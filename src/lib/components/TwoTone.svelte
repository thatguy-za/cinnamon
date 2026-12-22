<script lang="ts">
	// Headline with the first half of its words dimmed.
	let { text }: { text: string } = $props();
	let words = $derived(text.split(' '));
	let cut = $derived(Math.floor(words.length / 2));
</script>

{#if cut}<span class="text-muted">{words.slice(0, cut).join(' ')}</span>{' '}{/if}{words.slice(cut).join(' ')}
