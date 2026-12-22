<script lang="ts">
	import { untrack } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';

	let {
		name,
		label,
		items,
		multiline = false,
		placeholder
	}: {
		name: string;
		label: string;
		items: string[];
		multiline?: boolean;
		placeholder: string;
	} = $props();

	let next = 0;
	const row = (text = '') => ({ id: next++, text });
	let rows = $state(untrack(() => (items.length ? items.map(row) : [row()])));
	let focus = -1;

	function insert(after: number, texts = ['']) {
		const added = texts.map(row);
		focus = added.at(-1)!.id;
		rows.splice(after + 1, 0, ...added);
	}

	function remove(i: number) {
		rows.splice(i, 1);
		if (!rows.length) rows.push(row());
	}

	function keydown(event: KeyboardEvent, i: number) {
		if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
		event.preventDefault();
		insert(i);
	}

	// A pasted list becomes one row per line.
	function paste(event: ClipboardEvent, i: number) {
		const text = event.clipboardData?.getData('text') ?? '';
		const parts = text.split('\n').map((l) => l.trim()).filter(Boolean);
		if (parts.length < 2) return;
		event.preventDefault();
		if (rows[i].text) insert(i, parts);
		else {
			rows[i].text = parts[0];
			insert(i, parts.slice(1));
		}
	}

	const focusIf = (id: number) => (node: HTMLElement) => {
		if (focus === id) node.focus();
	};
</script>

<fieldset>
	<legend class="eyebrow mb-3 px-1">{label}</legend>
	<div class="panel p-4">
	<ul class="space-y-2">
		{#each rows as r, i (r.id)}
			<li class="flex items-start gap-2">
				{#if multiline}
					<span class="w-6 pt-3 text-center font-semibold text-accent">{i + 1}</span>
					<textarea {@attach focusIf(r.id)} class="field field-sizing-content min-h-20 resize-none" {name} bind:value={r.text} {placeholder} aria-label="{label} {i + 1}" onkeydown={(e) => keydown(e, i)} onpaste={(e) => paste(e, i)}></textarea>
				{:else}
					<input {@attach focusIf(r.id)} class="field" {name} bind:value={r.text} {placeholder} aria-label="{label} {i + 1}" enterkeyhint="next" onkeydown={(e) => keydown(e, i)} onpaste={(e) => paste(e, i)} />
				{/if}
				<button type="button" class="btn btn-icon text-muted" aria-label="Remove {label} {i + 1}" onclick={() => remove(i)}><Icon name="close" class="size-4" /></button>
			</li>
		{/each}
	</ul>
	<button type="button" class="btn mt-2 text-accent" onclick={() => insert(rows.length - 1)}><Icon name="plus" class="size-4" />Add {multiline ? 'step' : 'ingredient'}</button>
	</div>
</fieldset>
