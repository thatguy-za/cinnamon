<script lang="ts">
	import { onMount } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { afterNavigate } from '$app/navigation';
	import Icon from '#lib/components/Icon.svelte';
	import { enhance } from '$app/forms';
	import LogCook from '#lib/components/LogCook.svelte';
	import Stars from '#lib/components/Stars.svelte';
	import { formatDate } from '#lib/format-date.ts';
	import CookMode from '#lib/components/CookMode.svelte';
	import TwoTone from '#lib/components/TwoTone.svelte';
	import TickItem from '#lib/components/TickItem.svelte';
	import { fade } from '#lib/fade.ts';
	import { totalTime } from '#lib/format.ts';
	import { scale } from '#lib/ingredients.ts';

	let { data, form } = $props();
	let recipe = $derived(data.recipe);
	let cooks = $derived(data.cooks);
	let logger: LogCook;

	// Return to the book the recipe was opened from.
	let back = $state('/');
	afterNavigate(({ from }) => {
		if (from?.url.pathname === '/search') back = from.url.pathname + from.url.search;
	});

	const done = new SvelteSet<string>();
	const toggle = (key: string) => (done.has(key) ? done.delete(key) : done.add(key));

	// Servings is free text; scaling needs a number in it.
	let base = $derived(Number(recipe.servings.match(/\d+/)?.[0]) || 0);
	let servings = $derived(base);
	let scaling = $state(false);
	let ingredients = $derived(recipe.ingredients.map((line) => (base ? scale(line, servings / base) : line)));

	$effect(() => {
		void recipe.id;
		done.clear();
		scaling = false;
	});

	const time = (minutes: number | null) => totalTime({ prepMinutes: minutes, cookMinutes: null });
	let times = $derived(
		[
			{ label: 'prep', value: time(recipe.prepMinutes) },
			{ label: 'cook', value: time(recipe.cookMinutes) }
		].filter((t) => t.value)
	);

	// Keep the screen on while cooking. Only available over HTTPS or localhost.
	onMount(() => {
		let lock: WakeLockSentinel | undefined;
		let gone = false;
		const request = async () => {
			if (document.visibilityState !== 'visible') return;
			const next = await navigator.wakeLock?.request('screen').catch(() => undefined);
			if (gone) next?.release();
			else lock = next;
		};
		request();
		document.addEventListener('visibilitychange', request);
		return () => {
			gone = true;
			document.removeEventListener('visibilitychange', request);
			lock?.release();
		};
	});

	const float = 'btn btn-icon border border-line bg-ink/65 backdrop-blur-md';
</script>

<article class="mx-auto max-w-3xl lg:max-w-5xl lg:px-6">
	<div class="relative md:mt-6 md:overflow-hidden md:rounded-3xl {recipe.image ? 'h-[50svh] max-h-[30rem] min-h-80' : 'h-40 bg-linear-to-br from-raised to-surface'}" style:view-transition-name="recipe-{recipe.id}">
		{#if recipe.image}
			<img {@attach fade} src="/images/{recipe.image}.webp" alt={recipe.title} class="size-full object-cover" />
		{/if}
		<div class="absolute inset-x-0 top-0 flex justify-between p-4 pt-[calc(1rem+env(safe-area-inset-top))]">
			<a href={back} class={float} aria-label="Back"><Icon name="back" /></a>
			<a href="/recipes/{recipe.id}/edit" class={float} aria-label="Edit"><Icon name="edit" /></a>
		</div>
	</div>

	<div class="relative -mt-8 rounded-t-3xl bg-ink px-5 pt-7 md:mt-0 md:px-6">
		{#if recipe.tags.length}
			<div class="flex flex-wrap gap-x-3">
				{#each recipe.tags as tag (tag)}
					<a href="/search?tag={encodeURIComponent(tag)}" class="eyebrow text-accent">{tag}</a>
				{/each}
			</div>
		{/if}
		<h1 class="mt-2 text-4xl leading-tight font-semibold"><TwoTone text={recipe.title} /></h1>
		{#if recipe.description}<p class="mt-3 leading-relaxed text-cream/70">{recipe.description}</p>{/if}

		{#if cooks.average}
			<p class="mt-3 flex items-center gap-2 text-sm">
				<Stars value={cooks.average} />
				<span class="font-semibold">{cooks.average.toFixed(1)}</span>
				<span class="text-muted">{cooks.rated.map((p) => `${p.name} ${p.rating}`).join(' · ')}</span>
			</p>
		{/if}

		{#if recipe.servings || times.length}
			<div class="panel mt-5 flex divide-x divide-line overflow-hidden text-center lg:max-w-xl">
				{#if base}
					<button type="button" class="flex-1 cursor-pointer px-2 py-3 hover:bg-raised" aria-expanded={scaling} onclick={() => (scaling = !scaling)}>
						<span class="flex items-center justify-center gap-1 font-semibold text-accent">{servings}<Icon name="down" class="size-4" /></span>
						<span class="text-xs text-muted">servings</span>
					</button>
				{:else if recipe.servings}
					<div class="flex-1 px-2 py-3">
						<span class="block font-semibold">{recipe.servings}</span>
						<span class="text-xs text-muted">servings</span>
					</div>
				{/if}
				{#each times as t (t.label)}
					<div class="flex-1 px-2 py-3">
						<span class="block font-semibold">{t.value}</span>
						<span class="text-xs text-muted">{t.label}</span>
					</div>
				{/each}
			</div>
		{/if}
		{#if scaling}
			<div class="panel mt-2 flex items-center gap-3 p-2 lg:max-w-xl">
				<button type="button" class="btn btn-quiet btn-icon" aria-label="Fewer servings" disabled={servings <= 1} onclick={() => servings--}><Icon name="minus" /></button>
				<output class="flex-1 text-center font-semibold">{servings} servings</output>
				{#if servings !== base}<button type="button" class="btn text-muted" onclick={() => (servings = base)}>Reset</button>{/if}
				<button type="button" class="btn btn-quiet btn-icon" aria-label="More servings" onclick={() => servings++}><Icon name="plus" /></button>
			</div>
		{/if}


		{#if recipe.ingredients.length || recipe.steps.length}
			<div class="mt-4 lg:max-w-xl">
				{#key recipe.id}
					<CookMode title={recipe.title} {ingredients} steps={recipe.steps} {done} {toggle} finished={() => logger.open()} />
				{/key}
			</div>
		{/if}

		<button type="button" class="btn btn-quiet mt-3 w-full lg:max-w-xl" onclick={() => logger.open()}><Icon name="check" />I cooked this</button>
		{#key recipe.id}
			<LogCook bind:this={logger} error={form?.error} />
		{/key}

		<div class="mt-10 space-y-10 lg:grid lg:grid-cols-[2fr_3fr] lg:items-start lg:gap-6 lg:space-y-0">
			<section>
				<h2 class="eyebrow mb-3 px-1">Ingredients</h2>
				<ul class="panel divide-y divide-line px-4">
					{#each ingredients as item, i (i)}
						<li>
							<TickItem checked={done.has(`i${i}`)} toggle={() => toggle(`i${i}`)}>{item}</TickItem>
						</li>
					{/each}
				</ul>
			</section>
			<section>
				<h2 class="eyebrow mb-3 px-1">Method</h2>
				<ol class="panel divide-y divide-line px-4">
					{#each recipe.steps as step, i (i)}
						<li>
							<TickItem checked={done.has(`s${i}`)} toggle={() => toggle(`s${i}`)}>
								<span class="leading-relaxed"><span class="mr-2 font-semibold text-accent">{i + 1}.</span>{step}</span>
							</TickItem>
						</li>
					{/each}
				</ol>
			</section>
		</div>

		{#if cooks.log.length}
			<h2 class="eyebrow mt-10 mb-3 px-1">Cooked {cooks.log.length} {cooks.log.length === 1 ? 'time' : 'times'}</h2>
			<ul class="panel divide-y divide-line px-4">
				{#each cooks.log as c (c.id)}
					<li class="flex items-start gap-2 py-3">
						<div class="min-w-0 flex-1">
							<p class="text-sm font-semibold">{c.name} <span class="font-normal text-muted">· {formatDate(c.cookedOn)}</span></p>
							{#if c.rating}<Stars value={c.rating} />{/if}
							{#if c.note}<p class="mt-1 text-sm whitespace-pre-line text-cream/80">{c.note}</p>{/if}
						</div>
						{#if data.user?.role === 'admin' || data.user?.id === c.userId}
							<form method="POST" action="?/removeLog" use:enhance={({ cancel }) => { if (!confirm('Remove this entry?')) cancel(); }}>
								<input type="hidden" name="id" value={c.id} />
								<button class="btn btn-icon text-muted" aria-label="Remove entry from {formatDate(c.cookedOn)}"><Icon name="close" class="size-4" /></button>
							</form>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}

		{#if recipe.notes}
			<h2 class="eyebrow mt-10 mb-3 px-1">Notes</h2>
			<p class="panel p-4 leading-relaxed whitespace-pre-line text-cream/80">{recipe.notes}</p>
		{/if}
		{#if recipe.sourceUrl}
			<a href={recipe.sourceUrl} target="_blank" rel="noopener noreferrer" class="mt-4 inline-block text-accent underline">Original source</a>
		{/if}
		{#if recipe.author}<p class="mt-6 text-sm text-muted">Added by {recipe.author}{recipe.viaTelegram ? ' via Telegram' : ''}</p>{/if}

		{#if data.user?.role === 'admin'}
			<form method="POST" action="?/delete" class="mt-6" onsubmit={(e) => confirm('Delete this recipe?') || e.preventDefault()}>
				<button class="btn w-full border border-line text-red-500">Delete recipe</button>
			</form>
		{/if}
	</div>
</article>
