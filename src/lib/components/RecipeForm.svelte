<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import RowList from '#lib/components/RowList.svelte';

	type Recipe = {
		title: string;
		description: string;
		image: string | null;
		servings: string;
		prepMinutes: number | null;
		cookMinutes: number | null;
		sourceUrl: string;
		ingredients: string[];
		steps: string[];
		notes: string;
		tags: string[];
		categories: { id: number }[];
	};

	let {
		recipe,
		categories,
		error,
		submit,
		book,
		action
	}: {
		recipe?: Recipe;
		categories: { id: number; name: string }[];
		error?: string;
		submit: string;
		/** Recipe book to pre-select on a new recipe. */
		book?: number;
		action?: string;
	} = $props();

	let saving = $state(false);
	let preview = $state('');
	$effect(() => () => URL.revokeObjectURL(preview));

	function pick(event: Event) {
		const file = (event.currentTarget as HTMLInputElement).files?.[0];
		URL.revokeObjectURL(preview);
		preview = file ? URL.createObjectURL(file) : '';
	}
	let photo = $derived(preview || (recipe?.image ? `/images/${recipe.image}.webp` : ''));
</script>

<form
	method="POST"
	{action}
	enctype="multipart/form-data"
	class="space-y-8"
	use:enhance={() => {
		saving = true;
		return async ({ update }) => {
			await update({ reset: false });
			saving = false;
		};
	}}
>
	{#if error}<p role="alert" class="rounded-lg bg-red-950 p-3 text-red-200">{error}</p>{/if}

	<label class="press panel relative flex aspect-[16/10] cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden text-muted has-focus-visible:ring-2 has-focus-visible:ring-accent">
		{#if photo}
			<img src={photo} alt="" class="absolute inset-0 size-full object-cover" />
			<span class="relative mt-auto mb-3 self-center rounded-full bg-ink/60 px-4 py-2 text-sm font-medium text-cream backdrop-blur">Change photo</span>
		{:else}
			<Icon name="camera" class="size-8 text-accent" />
			<span class="text-sm font-medium">Add a photo</span>
		{/if}
		<input class="sr-only" type="file" name="image" accept="image/*" onchange={pick} />
	</label>

	<section>
		<h2 class="eyebrow mb-3 px-1">Details</h2>
		<div class="panel space-y-4 p-4">
			<label class="block text-sm font-medium">Title<input class="field mt-1.5 font-normal text-xl" name="title" required value={recipe?.title ?? ''} /></label>
			<label class="block text-sm font-medium">Description<textarea class="field mt-1.5 font-normal" name="description" rows="2" value={recipe?.description ?? ''}></textarea></label>
			<div class="grid grid-cols-3 gap-3">
				<label class="block text-sm font-medium">Serves<input class="field mt-1.5 font-normal" name="servings" value={recipe?.servings ?? ''} /></label>
				<label class="block text-sm font-medium">Prep (min)<input class="field mt-1.5 font-normal" type="number" inputmode="numeric" min="0" name="prepMinutes" value={recipe?.prepMinutes ?? ''} /></label>
				<label class="block text-sm font-medium">Cook (min)<input class="field mt-1.5 font-normal" type="number" inputmode="numeric" min="0" name="cookMinutes" value={recipe?.cookMinutes ?? ''} /></label>
			</div>
		</div>
	</section>

	<fieldset>
		<legend class="eyebrow mb-3 px-1">Recipe books</legend>
		<div class="panel space-y-4 p-4">
			<div class="flex flex-wrap gap-2">
				{#each categories as c (c.id)}
					<label class="chip press has-checked:border-accent has-checked:bg-accent has-checked:font-semibold has-checked:text-ink has-focus-visible:ring-2 has-focus-visible:ring-cream">
						<input type="checkbox" class="sr-only" name="category" value={c.id} checked={recipe ? recipe.categories.some((x) => x.id === c.id) : c.id === book} />
						{c.name}
					</label>
				{/each}
			</div>
			<label class="block text-sm font-medium">Tags <span class="text-xs font-normal text-muted">separated by commas</span><input class="field mt-1.5 font-normal" name="tags" value={recipe?.tags.join(', ') ?? ''} /></label>
		</div>
	</fieldset>

	<RowList name="ingredients" label="Ingredients" items={recipe?.ingredients ?? []} placeholder="200 g flour" />
	<RowList name="steps" label="Method" items={recipe?.steps ?? []} placeholder="Describe this step" multiline />

	<section>
		<h2 class="eyebrow mb-3 px-1">Notes and source</h2>
		<div class="panel space-y-4 p-4">
			<label class="block text-sm font-medium">Notes<textarea class="field mt-1.5 font-normal" name="notes" rows="2" value={recipe?.notes ?? ''}></textarea></label>
			<label class="block text-sm font-medium">Source link<input class="field mt-1.5 font-normal" type="url" name="sourceUrl" value={recipe?.sourceUrl ?? ''} /></label>
		</div>
	</section>

	<button class="btn btn-primary w-full" disabled={saving}>{saving ? 'Saving…' : submit}</button>
</form>
