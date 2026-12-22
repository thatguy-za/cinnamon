<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import TickItem from '#lib/components/TickItem.svelte';
	import { ingredientsFor } from '#lib/ingredients.ts';

	let {
		title,
		ingredients,
		steps,
		done,
		toggle,
		finished
	}: {
		title: string;
		ingredients: string[];
		steps: string[];
		/** Ticks are shared with the recipe page. */
		done: Set<string>;
		toggle: (key: string) => void;
		/** Called when the last step is completed. */
		finished: () => void;
	} = $props();

	let dialog: HTMLDialogElement;
	let step = $state(-1); // -1 is the ingredient checklist
	let needed = $derived(step < 0 ? [] : ingredientsFor(steps[step], ingredients));

	function start() {
		step = -1;
		dialog.showModal();
	}

	function finish() {
		dialog.close();
		finished();
	}
</script>

<button type="button" class="btn btn-primary w-full" onclick={start}><Icon name="play" />Start Cooking</button>

<dialog bind:this={dialog} aria-label="Cook mode" class="m-0 h-dvh max-h-none w-full max-w-none bg-ink text-cream open:animate-[fade-in_0.2s]">
	<div class="mx-auto flex h-full max-w-4xl flex-col p-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))]">
		<div class="flex items-center justify-between gap-3">
			<p class="truncate text-muted">{title}</p>
			<button type="button" class="btn btn-quiet btn-icon" aria-label="Close" onclick={() => dialog.close()}><Icon name="close" /></button>
		</div>

		<div class="flex-1 overflow-y-auto py-6">
			{#if step < 0}
				<h2 class="mb-2 text-2xl font-bold">Ingredients</h2>
				<ul>
					{#each ingredients as item, i (i)}
						<li class="border-b border-line">
							<TickItem checked={done.has(`i${i}`)} toggle={() => toggle(`i${i}`)}>{item}</TickItem>
						</li>
					{/each}
				</ul>
			{:else}
				<div class="mb-6 flex gap-1.5" aria-hidden="true">
					{#each steps as _, i (i)}<span class="h-1 flex-1 rounded-full {i <= step ? 'bg-accent' : 'bg-raised'}"></span>{/each}
				</div>
				<p class="eyebrow text-accent">Step {step + 1} of {steps.length}</p>
				<div class="md:flex md:gap-8">
					<p class="mt-4 flex-1 text-3xl leading-snug">{steps[step]}</p>
					{#if needed.length}
						<section class="mt-6 panel p-4 md:mt-4 md:w-72 md:self-start">
							<h3 class="eyebrow">For this step</h3>
							<ul>
								{#each needed as i (i)}
									<li class="pt-2 text-lg">{ingredients[i]}</li>
								{/each}
							</ul>
						</section>
					{/if}
				</div>
			{/if}
		</div>

		<div class="grid grid-cols-2 gap-3">
			<button type="button" class="btn btn-quiet" disabled={step < 0} onclick={() => step--}>Back</button>
			{#if step < steps.length - 1}
				<button type="button" class="btn btn-primary" onclick={() => step++}>{step < 0 ? 'First step' : 'Next'}</button>
			{:else}
				<button type="button" class="btn btn-primary" onclick={finish}>Done</button>
			{/if}
		</div>
	</div>
</dialog>
