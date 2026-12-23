<script lang="ts">
	import Logo from '#lib/components/Logo.svelte';
	import { version } from '../../../package.json';

	let { form } = $props();
</script>

<form method="POST" class="mx-auto max-w-sm px-5 py-16">
	<h1><Logo class="mx-auto h-16" /></h1>
	<p class="mt-4 text-center text-muted">Log in to your household.</p>
	<div class="panel mt-8 space-y-4 p-4">
		{#if form?.error}<p role="alert" class="text-sm text-red-500">{form.error}</p>{/if}
		<label class="block text-sm font-medium">Username<input class="field mt-1.5 font-normal" name="username" required autocapitalize="none" autocomplete="username" value={form?.username ?? ''} /></label>
		<label class="block text-sm font-medium">Password<input class="field mt-1.5 font-normal" type="password" name="password" required autocomplete="current-password" /></label>
		<button class="btn btn-primary w-full">Log in</button>
	</div>
	<p class="mt-6 text-center text-xs text-muted">Version {version}</p>
</form>
