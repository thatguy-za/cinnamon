<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';

	let { value, class: klass = 'size-4' }: { value: number; class?: string } = $props();
</script>

<span class="inline-flex text-accent" role="img" aria-label="{value} out of 5 stars">
	{#each [1, 2, 3, 4, 5] as n (n)}
		<Icon name="star" class="{klass} {n <= Math.round(value) ? 'fill-current' : 'opacity-35'}" />
	{/each}
</span>
