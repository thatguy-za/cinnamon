<script lang="ts">
	import AccountForm from '#lib/components/AccountForm.svelte';

	let { form } = $props();
</script>

<form method="POST" class="mx-auto max-w-sm px-5 py-16">
	<h1 class="text-center text-5xl font-semibold text-accent">Cinnamon</h1>
	<p class="mt-2 text-center text-muted">Create the admin account for your household.</p>
	<div class="panel mt-8 space-y-4 p-4">
		{#if form?.error}<p role="alert" class="text-sm text-red-500">{form.error}</p>{/if}
		<AccountForm values={form ?? undefined} />
		<button class="btn btn-primary w-full">Get started</button>
	</div>
</form>
