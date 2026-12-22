<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';

	let { error }: { error?: string } = $props();

	let dialog: HTMLDialogElement;
	let rating = $state(0);
	let date = $state('');
	let note = $state('');
	let today = $state('');
	let saving = $state(false);

	export function open() {
		today = date = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local time
		rating = 0;
		note = '';
		dialog.showModal();
	}
</script>

<dialog bind:this={dialog} aria-label="Log a cook" class="m-0 mt-auto w-full max-w-none rounded-t-3xl border border-line bg-surface text-cream backdrop:bg-black/60 md:m-auto md:max-w-md md:rounded-3xl">
	<form
		method="POST"
		action="?/log"
		class="space-y-4 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
		use:enhance={() => {
			saving = true;
			return async ({ result, update }) => {
				await update({ reset: false });
				saving = false;
				if (result.type === 'success') dialog.close();
			};
		}}
	>
		<div class="flex items-center justify-between">
			<h2 class="text-2xl font-semibold">How was it?</h2>
			<button type="button" class="btn btn-quiet btn-icon" aria-label="Close" onclick={() => dialog.close()}><Icon name="close" /></button>
		</div>
		{#if error}<p role="alert" class="text-red-500">{error}</p>{/if}

		<fieldset class="flex justify-center gap-1">
			<legend class="sr-only">Your rating</legend>
			{#each [1, 2, 3, 4, 5] as n (n)}
				<label class="press cursor-pointer rounded-full p-2 text-accent has-focus-visible:ring-2 has-focus-visible:ring-accent">
					<input type="radio" class="sr-only" name="rating" value={n} bind:group={rating} />
					<span class="sr-only">{n} stars</span>
					<Icon name="star" class="size-9 {n <= rating ? 'fill-current' : 'opacity-35'}" />
				</label>
			{/each}
		</fieldset>

		<label class="block text-sm font-medium">Cooked on<input class="field mt-1.5 font-normal" type="date" name="cookedOn" required max={today} bind:value={date} /></label>
		<label class="block text-sm font-medium">Notes<textarea class="field mt-1.5 font-normal" name="note" rows="2" placeholder="Anything to change next time?" bind:value={note}></textarea></label>
		<button class="btn btn-primary w-full" disabled={saving}>{saving ? 'Saving…' : 'Save to cook log'}</button>
	</form>
</dialog>
