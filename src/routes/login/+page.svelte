<script lang="ts">
	let { form } = $props();
</script>

<form method="POST" class="mx-auto max-w-sm px-5 py-16">
	<h1 class="text-center text-5xl font-semibold text-accent">Cinnamon</h1>
	<p class="mt-2 text-center text-muted">Log in to your household.</p>
	<div class="panel mt-8 space-y-4 p-4">
		{#if form?.error}<p role="alert" class="text-sm text-red-500">{form.error}</p>{/if}
		<label class="block text-sm font-medium">Username<input class="field mt-1.5 font-normal" name="username" required autocapitalize="none" autocomplete="username" value={form?.username ?? ''} /></label>
		<label class="block text-sm font-medium">Password<input class="field mt-1.5 font-normal" type="password" name="password" required autocomplete="current-password" /></label>
		<button class="btn btn-primary w-full">Log in</button>
	</div>
</form>
