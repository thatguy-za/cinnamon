<script lang="ts">
	import RecipeForm from '#lib/components/RecipeForm.svelte';

	let { data, form } = $props();
</script>

<div class="mx-auto max-w-2xl p-4 md:p-6">
	<div class="mb-4 flex items-center justify-between">
		<h1 class="text-4xl font-semibold">Edit recipe</h1>
		<a href="/recipes/{data.recipe.id}" class="btn btn-quiet">Cancel</a>
	</div>
	<RecipeForm recipe={data.recipe} categories={data.categories} error={form?.error} submit="Save changes" />
</div>
