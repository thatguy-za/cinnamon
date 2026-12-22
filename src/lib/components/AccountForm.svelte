<script lang="ts">
	let { values }: { values?: { name?: string; username?: string } } = $props();
</script>

<label class="block text-sm font-medium">Your name<input class="field mt-1.5 font-normal" name="name" required autocomplete="name" value={values?.name ?? ''} /></label>
<label class="block text-sm font-medium">Username<input class="field mt-1.5 font-normal" name="username" required autocapitalize="none" autocomplete="username" value={values?.username ?? ''} /></label>
<label class="block text-sm font-medium">Password<input class="field mt-1.5 font-normal" type="password" name="password" required minlength="8" autocomplete="new-password" /></label>
