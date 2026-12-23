<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';

	let { data } = $props();

	const filters = [
		['', 'All'],
		['telegram', 'Telegram'],
		['ai', 'AI'],
		['video', 'Video'],
		['account', 'Accounts'],
		['error', 'Errors']
	];
	const when = (at: Date) => at.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' });
</script>

<div class="mx-auto max-w-3xl p-5 pt-[calc(1.5rem+env(safe-area-inset-top))] md:p-8">
	<a href="/settings" class="btn btn-quiet btn-icon" aria-label="Back to Household"><Icon name="back" /></a>
	<h1 class="mt-4 text-4xl font-semibold">Logs</h1>
	<p class="mt-1 text-sm text-muted">Kept for 90 days.</p>

	<nav class="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none]" aria-label="Filter">
		{#each filters as [value, label] (value)}
			<a href={value ? `?show=${value}` : '?'} aria-current={data.show === value} class="chip press flex shrink-0 items-center {data.show === value ? 'border-cream bg-cream font-semibold text-ink' : ''}">{label}</a>
		{/each}
	</nav>

	{#if data.entries.length}
		<ul class="panel mt-4 divide-y divide-line px-4">
			{#each data.entries as e (e.id)}
				<li class="py-3">
					<p class="text-xs text-muted">{when(e.at)} · {e.kind}{e.name ? ` · ${e.name}` : ''}</p>
					<p class="mt-0.5 text-sm break-words {e.level === 'error' ? 'text-red-500' : ''}">{e.message}</p>
					{#if e.detail}
						<details class="mt-1">
							<summary class="cursor-pointer py-1 text-sm text-accent">Details</summary>
							<pre class="mt-1 max-h-96 overflow-auto rounded-2xl bg-raised p-3 text-xs break-words whitespace-pre-wrap">{e.detail}</pre>
						</details>
					{/if}
				</li>
			{/each}
		</ul>
		{#if data.older}
			<a href="?{data.show ? `show=${data.show}&` : ''}before={data.older}" class="btn btn-quiet mt-4 w-full">Older entries</a>
		{/if}
	{:else}
		<p class="mt-8 text-center text-muted">Nothing logged here yet.</p>
	{/if}
</div>
