<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import RecipeForm from '#lib/components/RecipeForm.svelte';

	let { data, form } = $props();
	let reading = $state(false);

	// Kept apart from `form`, so that a failed save does not throw the draft away.
	let draft = $state.raw<NonNullable<typeof form>['draft']>();
	$effect.pre(() => {
		if (form?.draft) draft = form.draft;
	});
</script>

<div class="mx-auto max-w-2xl p-4 md:p-6">
	<h1 class="mb-5 text-4xl font-semibold">New recipe</h1>

	{#if data.aiReady}
		<form
			method="POST"
			action="?/scan"
			enctype="multipart/form-data"
			class="mb-6"
			use:enhance={() => {
				reading = true;
				return async ({ result, update }) => {
					await update({ navigate: false });
					reading = false;
					if (result.type === 'error') alert('Reading the photo failed. Try a smaller photo.');
				};
			}}
		>
			<label class="btn btn-quiet w-full has-focus-visible:ring-2 has-focus-visible:ring-accent" aria-busy={reading}>
				<Icon name="camera" />
				{reading ? 'Reading your photo…' : 'Fill in from a photo'}
				<input class="sr-only" type="file" name="photos" accept="image/*" multiple disabled={reading} onchange={(e) => e.currentTarget.form?.requestSubmit()} />
			</label>
			<p class="mt-2 text-center text-xs text-muted">A cookbook page, recipe card or finished dish. Photos are sent to your AI provider.</p>
			{#if form?.scanError}<p role="alert" class="mt-2 text-center text-red-500">{form.scanError}</p>{/if}
			{#if draft}<p role="status" class="mt-2 text-center text-accent">Check the details below, then save.</p>{/if}
		</form>
	{:else if data.user?.role === 'admin'}
		<a href="/settings#ai" class="btn btn-quiet mb-6 w-full"><Icon name="camera" />Set up AI to add from a photo</a>
	{/if}

	{#key draft}
		<RecipeForm recipe={draft} categories={data.categories} book={data.book} error={form?.error} action="?/save" submit="Save recipe" />
	{/key}
</div>
