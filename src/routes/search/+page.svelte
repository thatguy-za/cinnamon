<script lang="ts">
	import { goto } from '$app/navigation';
	import Icon from '#lib/components/Icon.svelte';
	import TwoTone from '#lib/components/TwoTone.svelte';
	import RecipeCard from '#lib/components/RecipeCard.svelte';

	let { data } = $props();
	let timer: ReturnType<typeof setTimeout>;

	const link = (q: string, tag: string, sort: string = data.sort) => {
		const params = new URLSearchParams();
		if (data.category) params.set('category', String(data.category));
		if (q) params.set('q', q);
		if (tag) params.set('tag', tag);
		if (sort !== 'az') params.set('sort', sort);
		return `/search?${params}`;
	};

	function search(event: Event) {
		const q = (event.currentTarget as HTMLInputElement).value;
		clearTimeout(timer);
		timer = setTimeout(() => goto(link(q, data.tag), { replace: true, reset: false }), 250);
	}

	let add = $derived(`/recipes/new${data.category > 0 ? `?book=${data.category}` : ''}`);
</script>

<div class="mx-auto max-w-4xl p-5 pt-[calc(1rem+env(safe-area-inset-top))] md:p-8">
	<div class="flex justify-between">
		<a href="/" class="btn btn-quiet btn-icon" aria-label="Recipe books"><Icon name="back" /></a>
		<a href={add} class="btn btn-quiet btn-icon" aria-label="Add a recipe"><Icon name="plus" /></a>
	</div>
	<h1 class="mt-5 text-4xl font-semibold"><TwoTone text={data.name} /></h1>
	<div class="mt-1 flex items-center justify-between gap-3">
		<p class="text-sm text-muted">{data.results.length} {data.results.length === 1 ? 'recipe' : 'recipes'}</p>
		<select class="cursor-pointer h-11 rounded-full border border-line bg-surface px-3 text-sm" aria-label="Sort by" value={data.sort} onchange={(e) => goto(link(data.q, data.tag, e.currentTarget.value), { replace: true, reset: false })}>
			<option value="az">A to Z</option>
			<option value="newest">Newest</option>
			<option value="rated">Top rated</option>
			<option value="quickest">Quickest</option>
		</select>
	</div>

	<form action="/search" class="relative mt-5">
		<Icon name="search" class="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" />
		<input class="field pl-12" type="search" name="q" value={data.q} oninput={search} placeholder="Search recipes or ingredients" aria-label="Search" />
		{#if data.category}<input type="hidden" name="category" value={data.category} />{/if}
		{#if data.sort !== 'az'}<input type="hidden" name="sort" value={data.sort} />{/if}
	</form>

	{#if data.tags.length}
		<div class="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none]">
			{#each data.tags as tag (tag)}
				<a href={link(data.q, data.tag === tag ? '' : tag)} aria-current={data.tag === tag} class="chip press {data.tag === tag ? 'border-cream bg-cream font-semibold text-ink' : ''}">{tag}</a>
			{/each}
		</div>
	{/if}

	{#if data.results.length}
		<ul class="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
			{#each data.results as recipe (recipe.id)}
				<li><RecipeCard {recipe} /></li>
			{/each}
		</ul>
	{:else}
		<div class="py-16 text-center">
			<div class="mx-auto flex size-16 items-center justify-center rounded-full bg-surface text-accent"><Icon name="pot" class="size-8" /></div>
			{#if data.q || data.tag}
				<h2 class="mt-4 text-xl font-semibold">Nothing matches</h2>
				<p class="mt-1 text-sm text-muted">Try another word, or clear the filter.</p>
			{:else}
				<h2 class="mt-4 text-xl font-semibold">No recipes yet</h2>
				<p class="mt-1 text-sm text-muted">This book is waiting for its first one.</p>
				<a href={add} class="btn btn-primary mt-5">Add a recipe</a>
			{/if}
		</div>
	{/if}
</div>
