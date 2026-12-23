<script lang="ts">
	import { onMount } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import RecipeCard from '#lib/components/RecipeCard.svelte';
	import { fade } from '#lib/fade.ts';

	let { data } = $props();

	// Empty books would otherwise take as much room as full ones. "All recipes" always shows.
	let full = $derived(data.books.filter((b) => b.count || !b.id));
	let empty = $derived(data.books.filter((b) => !b.count && b.id));

	// Set in the browser, so it follows the phone's clock rather than the server's.
	let greeting = $state('Hello');
	onMount(() => {
		const hour = new Date().getHours();
		greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
	});
</script>

<div class="mx-auto max-w-4xl p-5 pt-[calc(1.5rem+env(safe-area-inset-top))] md:p-8">
	<div class="flex items-center gap-3">
		<span class="flex size-11 items-center justify-center rounded-full bg-sage text-lg font-semibold text-white" aria-hidden="true">{data.user?.name.charAt(0).toUpperCase()}</span>
		<div class="leading-tight">
			<p class="text-xs text-muted">{greeting},</p>
			<p class="text-sm font-semibold">{data.user?.name}</p>
		</div>
	</div>

	<h1 class="mt-6 text-4xl leading-tight font-semibold">
		<span class="text-muted">What shall we</span><br />cook today?
	</h1>

	<form action="/search" class="relative mt-6">
		<Icon name="search" class="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" />
		<input class="field pl-12" type="search" name="q" placeholder="Search recipes or ingredients" aria-label="Search recipes" />
	</form>

	{#if data.recent.length}
		<h2 class="eyebrow mt-8 mb-3">Recently added</h2>
		<ul class="-mx-5 flex gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] md:-mx-8 md:px-8">
			{#each data.recent as recipe (recipe.id)}
				<li class="w-36 shrink-0 md:w-44"><RecipeCard {recipe} /></li>
			{/each}
		</ul>
	{/if}

	<h2 class="eyebrow mt-8 mb-3">Recipe books</h2>
	<ul class="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-3">
		{#each full as book (book.id)}
			<li>
				<a href={book.id ? `/search?category=${book.id}` : '/search'} class="press block">
					<div class="grid aspect-square gap-0.5 overflow-hidden rounded-3xl bg-raised shadow-soft {book.covers.length > 1 ? 'grid-cols-[2fr_1fr] grid-rows-2' : ''}">
						{#each book.covers as cover, i (cover)}
							<img {@attach fade} src="/images/{cover}-thumb.webp" alt="" class="size-full min-h-0 object-cover {i === 0 && book.covers.length > 1 ? 'row-span-2' : ''} {book.covers.length === 2 && i === 1 ? 'row-span-2' : ''}" />
						{:else}
							<div class="flex items-center justify-center bg-linear-to-br from-raised to-surface text-6xl text-accent/50">{book.name.charAt(0)}</div>
						{/each}
					</div>
					<h2 class="mt-3 truncate text-lg font-semibold">{book.name}</h2>
					<p class="text-sm text-muted">{book.count} {book.count === 1 ? 'recipe' : 'recipes'}</p>
				</a>
			</li>
		{/each}
	</ul>

	<div class="mt-6 flex flex-wrap gap-2">
		{#each empty as book (book.id)}
			<a href="/search?category={book.id}" class="chip press flex items-center text-muted">{book.name}</a>
		{/each}
		<a href="/settings#books" class="chip press flex items-center gap-1 border-dashed text-muted"><Icon name="plus" class="size-4" />New book</a>
	</div>
</div>
