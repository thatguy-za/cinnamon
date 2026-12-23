<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { fade } from '#lib/fade.ts';
	import { totalTime } from '#lib/format.ts';

	let {
		recipe
	}: {
		recipe: {
			id: number;
			title: string;
			image: string | null;
			prepMinutes: number | null;
			cookMinutes: number | null;
			rating: number | null;
		};
	} = $props();
	let time = $derived(totalTime(recipe));
</script>

<a href="/recipes/{recipe.id}" class="group press relative block aspect-[3/4] overflow-hidden rounded-3xl bg-raised shadow-soft" style:view-transition-name="recipe-{recipe.id}">
	{#if recipe.image}
		<img {@attach fade} src="/images/{recipe.image}-thumb.webp" alt="" loading="lazy" class="size-full object-cover transition-[scale] duration-300 group-hover:scale-105" />
	{:else}
		<div class="flex size-full items-center justify-center bg-linear-to-br from-raised to-surface pb-12 text-6xl text-accent/40">
			{recipe.title.charAt(0).toUpperCase()}
		</div>
	{/if}
	{#if time}
		<span class="absolute top-2 left-2 rounded-full bg-ink/75 px-2.5 py-1 text-[0.6875rem] font-semibold backdrop-blur-md">{time}</span>
	{/if}
	<div class="absolute inset-x-1.5 bottom-1.5 rounded-2xl border border-line bg-ink/75 px-3 py-2 backdrop-blur-md">
		<h3 class="line-clamp-2 text-sm leading-snug font-medium">{recipe.title}</h3>
		{#if recipe.rating}
			<p class="mt-0.5 flex items-center gap-1 text-xs font-semibold text-accent"><Icon name="star" class="size-3 fill-current" />{recipe.rating.toFixed(1)}</p>
		{/if}
	</div>
</a>
