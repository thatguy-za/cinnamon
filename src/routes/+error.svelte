<script lang="ts">
	import { page } from '$app/state';
</script>

<div class="p-8 text-center">
	<h1 class="text-4xl font-bold">{page.status}</h1>
	<p class="mt-2 text-muted">{page.error?.message}</p>
	<a href="/" class="btn btn-quiet mt-6">Back home</a>
</div>
