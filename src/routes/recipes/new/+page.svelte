<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import RecipeForm from '#lib/components/RecipeForm.svelte';

	let { data, form } = $props();
	let reading = $state<'' | 'photo' | 'link'>('');
	let choice = $state<'' | 'link' | 'type'>('');

	// Kept apart from `form`, so that a failed save does not throw the draft away.
	let draft = $state.raw<NonNullable<typeof form>['draft']>();
	$effect.pre(() => {
		if (form?.draft) draft = form.draft;
	});
	// With no AI there is nothing to choose between.
	let showForm = $derived(!data.aiReady || choice === 'type' || !!draft || !!form?.error);

	const card = 'press panel flex cursor-pointer flex-col items-center gap-2 px-2 py-4 text-center text-sm font-medium has-focus-visible:ring-2 has-focus-visible:ring-accent';
</script>

<div class="mx-auto max-w-2xl p-4 md:p-6">
	<h1 class="mb-5 text-4xl font-semibold">New recipe</h1>

	{#if data.aiReady}
		<div class="mb-6 grid grid-cols-3 gap-3">
			<form
				method="POST"
				action="?/scan"
				enctype="multipart/form-data"
				class="contents"
				use:enhance={() => {
					reading = 'photo';
					return async ({ result, update }) => {
						await update({ navigate: false });
						reading = '';
						choice = '';
						if (result.type === 'error') alert('Reading the photo failed. Try a smaller photo.');
					};
				}}
			>
				<label class={card} aria-busy={reading === 'photo'}>
					<Icon name="camera" class="size-7 text-accent" />
					{reading === 'photo' ? 'Reading…' : 'From a photo'}
					<input class="sr-only" type="file" name="photos" accept="image/*" multiple disabled={!!reading} onchange={(e) => e.currentTarget.form?.requestSubmit()} />
				</label>
			</form>
			<button type="button" class="{card} {choice === 'link' ? 'border-accent' : ''}" aria-pressed={choice === 'link'} onclick={() => (choice = 'link')}>
				<Icon name="play" class="size-7 text-accent" />
				From a video
			</button>
		<button type="button" class="{card} {showForm && !draft ? 'border-accent' : ''}" aria-pressed={choice === 'type'} onclick={() => (choice = 'type')}>
			<Icon name="edit" class="size-7 text-accent" />
			Type it in
		</button>
		</div>
	{/if}

	{#if !data.aiReady && data.user?.role === 'admin'}
		<p class="mb-6 text-center text-sm text-muted"><a href="/settings#ai" class="text-accent underline">Set up AI</a> to add recipes from a photo or video.</p>
	{/if}
	{#if form?.scanError}<p role="alert" class="mb-6 text-center text-red-500">{form.scanError}</p>{/if}
	{#if draft}<p role="status" class="mb-6 text-center text-accent">Check the details below, then save.</p>{/if}

	{#if choice === 'link'}
		<form
			method="POST"
			action="?/link"
			class="panel mb-6 space-y-3 p-4"
			use:enhance={() => {
				reading = 'link';
				return async ({ update }) => {
					await update({ reset: false });
					reading = '';
				};
			}}
		>
			<label class="block text-sm font-medium">YouTube Short or Instagram reel
				<input class="field mt-1.5 font-normal" type="url" name="url" required placeholder="https://…" />
			</label>
			<button class="btn btn-primary w-full" disabled={!!reading}>{reading === 'link' ? 'Reading the video, about a minute…' : 'Save from video'}</button>
			{#if form?.linkError}<p role="alert" class="text-sm text-red-500">{form.linkError}</p>{/if}
		</form>
	{:else if showForm}
		{#key draft}
			<RecipeForm recipe={draft} categories={data.categories} book={data.book} error={form?.error} action="?/save" submit="Save recipe" />
		{/key}
	{/if}
</div>
