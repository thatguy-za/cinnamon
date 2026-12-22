<script lang="ts">
	import type { Snippet } from 'svelte';

	let { checked, toggle, children }: { checked: boolean; toggle: () => void; children: Snippet } =
		$props();
</script>

<label class="flex cursor-pointer items-start gap-3 py-3.5 text-[1.0625rem] transition-opacity has-checked:line-through has-checked:opacity-40">
	<input type="checkbox" {checked} onchange={toggle} class="mt-0.5 size-6 shrink-0 cursor-pointer appearance-none rounded-full border-2 border-muted checked:border-accent checked:bg-accent" />
	{@render children()}
</label>
