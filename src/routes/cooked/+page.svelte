<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Stars from '#lib/components/Stars.svelte';
	import { formatDate } from '#lib/format-date.ts';

	let { data } = $props();

	let months = $derived(
		Object.entries(Object.groupBy(data.cooked, (c) => formatDate(c.cookedOn, { month: 'long', year: 'numeric' })))
	);
</script>

<div class="mx-auto max-w-2xl p-5 pt-[calc(1.5rem+env(safe-area-inset-top))] md:p-8">
	<h1 class="text-4xl font-semibold">Cooked</h1>

	{#each months as [month, entries] (month)}
		<h2 class="eyebrow mt-8 mb-3">{month}</h2>
		<ul class="space-y-3">
			{#each entries as c (c.recipeId)}
				<li>
					<a href="/recipes/{c.recipeId}" class="panel press flex gap-3 p-2.5">
						<div class="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-raised text-2xl text-accent/60">
							{#if c.image}
								<img src="/images/{c.image}-thumb.webp" alt="" loading="lazy" class="size-full object-cover" />
							{:else}
								{c.title.charAt(0)}
							{/if}
						</div>
						<div class="min-w-0 flex-1 self-center">
							<h3 class="truncate font-semibold">{c.title}</h3>
							<p class="text-sm text-muted">{c.times === 1 ? 'Cooked once' : `Cooked ${c.times} times`} · {c.times === 1 ? '' : 'last '}{formatDate(c.cookedOn, { weekday: 'short', day: 'numeric' })}</p>
							{#if c.average}
								<p class="flex items-center gap-1.5 text-sm"><Stars value={c.average} /><span class="font-semibold">{c.average.toFixed(1)}</span></p>
							{/if}
							{#if c.note}<p class="truncate text-sm text-cream/70">{c.note}</p>{/if}
						</div>
					</a>
				</li>
			{/each}
		</ul>
	{:else}
		<div class="py-16 text-center">
			<div class="mx-auto flex size-16 items-center justify-center rounded-full bg-surface text-accent"><Icon name="pot" class="size-8" /></div>
			<h2 class="mt-4 text-xl font-semibold">Nothing cooked yet</h2>
			<p class="mt-1 text-sm text-muted">Open a recipe and tap “I cooked this”.</p>
		</div>
	{/each}
</div>
